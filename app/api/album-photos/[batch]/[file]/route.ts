import { readAlbumPhoto } from '../../../../../lib/albumStore';

export async function GET(_request: Request, { params }: { params: Promise<{ batch: string; file: string }> }) {
  const { batch, file } = await params;
  const photo = await readAlbumPhoto(batch, file);
  if (!photo) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(photo.bytes), {
    headers: {
      'Content-Type': photo.type,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
