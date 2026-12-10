import { createHash, randomUUID } from 'node:crypto';
import { link, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import { UploadError } from './localUpload';

export const publicationId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const imageDirectory = path.join(process.cwd(), 'data', 'publication-images');

type Draft = {
  kind: 'moment' | 'chatter';
  requestId: string;
  body: string;
  title: string;
  location: string;
  mood: string;
  tags: string[];
  files: { bytes: Buffer; extension: 'jpg' | 'png' | 'webp' | 'gif' }[];
};

// Keep Markdown and images invisible to the list readers until every file is ready.
export async function savePublication(draft: Draft) {
  const isMoment = draft.kind === 'moment';
  const slug = draft.kind + '-' + draft.requestId.toLowerCase();
  const directory = path.join(process.cwd(), isMoment ? 'moments' : 'chatters');
  const target = path.join(directory, slug + '.md');
  const attempt = randomUUID();
  const tempMarkdown = path.join(directory, '.' + attempt + '.tmp');
  const attachments = path.join(imageDirectory, attempt);
  const images: string[] = [];
  const fingerprint = createHash('sha256').update(JSON.stringify([
    draft.body, draft.title, draft.location, draft.mood, draft.tags,
    draft.files.map(file => createHash('sha256').update(file.bytes).digest('hex')),
  ])).digest('hex');
  let ownedAttachments = false;
  let published = false;
  try {
    await mkdir(directory, { recursive: true });
    if (draft.files.length) {
      await mkdir(imageDirectory, { recursive: true });
      await mkdir(attachments);
      ownedAttachments = true;
      for (const [index, file] of draft.files.entries()) {
        const name = index + '.' + file.extension;
        await writeFile(path.join(attachments, name), file.bytes);
        images.push('/api/publication-images/' + attempt + '/' + name);
      }
    }
    const date = new Date().toISOString();
    const metadata = isMoment
      ? { id: slug, date, location: draft.location, images }
      : { title: draft.title, date, tags: draft.tags, mood: draft.mood, cover: images[0] || '' };
    // Only serialize metadata with gray-matter. Passing a raw body to stringify()
    // would first parse an opening Markdown horizontal rule as new front matter.
    const header = matter.stringify('', { ...metadata, publicationHash: fingerprint });
    await writeFile(tempMarkdown, header + draft.body + '\n', { flag: 'wx' });
    try {
      // A hard link publishes the complete document and never replaces an existing one.
      await link(tempMarkdown, target);
      published = true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      const saved = matter(await readFile(target, 'utf8'));
      if (saved.data.publicationHash !== fingerprint) {
        throw new UploadError('此发布编号已保存过其他内容，请重新打开发表窗口。', 409);
      }
    }
    return slug;
  } finally {
    await rm(tempMarkdown, { force: true });
    if (ownedAttachments && !published) await rm(attachments, { recursive: true, force: true });
  }
}

export async function readPublicationImage(batch: string, name: string) {
  if (!publicationId.test(batch) || !/^[0-8]\.(jpg|png|webp|gif)$/.test(name)) return null;
  try {
    const bytes = await readFile(path.join(imageDirectory, batch, name));
    const extension = path.extname(name).slice(1);
    return { bytes, type: 'image/' + (extension === 'jpg' ? 'jpeg' : extension) };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}
