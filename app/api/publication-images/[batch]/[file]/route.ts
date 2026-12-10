import { readPublicationImage } from '../../../../../lib/publicationStore';

export async function GET(_request: Request, { params }: { params: Promise<{ batch: string; file: string }> }) {
  const { batch, file } = await params;
  const image = await readPublicationImage(batch, file);
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(image.bytes), {
    headers: {
      'Content-Type': image.type,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
