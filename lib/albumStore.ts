import { mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { albums as originalAlbums, type Album, type Photo } from '../data/albums';

const uploadDirectory = path.join(process.cwd(), 'data', 'uploaded-albums');
const batchIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

type AlbumDetails = Pick<Album, 'title' | 'description' | 'date' | 'cover'>;
type UploadBatch = {
  albumId: string;
  savedAt: number;
  details?: AlbumDetails;
  photos: Photo[];
};
type AlbumUpload = {
  requestId: string;
  albumId: string;
  title: string;
  description: string;
  date: string;
  coverIndex: number;
  photos: { bytes: Buffer; extension: 'jpg' | 'png' | 'gif' | 'webp'; caption: string }[];
};

export class AlbumNotFoundError extends Error {}

function isMissing(error: unknown) {
  return (error as NodeJS.ErrnoException)?.code === 'ENOENT';
}

async function readBatch(id: string): Promise<UploadBatch> {
  return JSON.parse(await readFile(path.join(uploadDirectory, id, 'album.json'), 'utf8'));
}

export async function getAlbums(): Promise<Album[]> {
  let entries;
  try {
    entries = await readdir(uploadDirectory, { withFileTypes: true });
  } catch (error) {
    if (isMissing(error)) return originalAlbums;
    throw error;
  }
  const batches = await Promise.all(entries.filter(entry => entry.isDirectory() && batchIdPattern.test(entry.name))
    .map(entry => readBatch(entry.name)));
  batches.sort((a, b) => a.savedAt - b.savedAt);
  const albums = originalAlbums.map(album => ({ ...album, photos: [...album.photos] }));
  for (const batch of batches) {
    if (batch.details) albums.unshift({ id: batch.albumId, ...batch.details, photos: [] });
  }
  const byId = new Map(albums.map(album => [album.id, album]));
  for (const batch of batches) byId.get(batch.albumId)?.photos.push(...batch.photos);
  return albums;
}

export async function saveAlbumUpload(input: AlbumUpload): Promise<Album> {
  if (!batchIdPattern.test(input.requestId)) throw new Error('Invalid upload identifier');
  const albumId = input.albumId || input.requestId;
  if (input.albumId && !(await getAlbums()).some(album => album.id === albumId)) {
    throw new AlbumNotFoundError();
  }
  await mkdir(uploadDirectory, { recursive: true });
  const staging = await mkdtemp(path.join(uploadDirectory, '.upload-'));
  try {
    const photos: Photo[] = [];
    for (const [index, photo] of input.photos.entries()) {
      const filename = index + '.' + photo.extension;
      await writeFile(path.join(staging, filename), photo.bytes);
      photos.push({ url: '/api/album-photos/' + input.requestId + '/' + filename, caption: photo.caption });
    }
    const batch: UploadBatch = { albumId, savedAt: Date.now(), photos };
    if (!input.albumId) {
      batch.details = { title: input.title, description: input.description, date: input.date.replaceAll('-', '.'), cover: photos[input.coverIndex].url };
    }
    await writeFile(path.join(staging, 'album.json'), JSON.stringify(batch, null, 2));
    // Publish a complete batch at once. Simultaneous additions never rewrite one another.
    try {
      await rename(staging, path.join(uploadDirectory, input.requestId));
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (!['EEXIST', 'ENOTEMPTY', 'EPERM', 'EACCES'].includes(code ?? '')) throw error;
      const existing = await readBatch(input.requestId).catch(() => null);
      if (existing?.albumId !== albumId) throw error;
    }
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
  const saved = (await getAlbums()).find(album => album.id === albumId);
  if (!saved) throw new AlbumNotFoundError();
  return saved;
}

export async function readAlbumPhoto(batchId: string, filename: string) {
  if (!batchIdPattern.test(batchId) || !/^\d{1,2}\.(jpg|png|webp|gif)$/.test(filename)) return null;
  try {
    const bytes = await readFile(path.join(uploadDirectory, batchId, filename));
    const extension = path.extname(filename).slice(1);
    return { bytes, type: 'image/' + (extension === 'jpg' ? 'jpeg' : extension) };
  } catch (error) {
    if (isMissing(error)) return null;
    throw error;
  }
}
