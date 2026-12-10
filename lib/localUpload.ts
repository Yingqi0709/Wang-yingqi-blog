import { isLocalAlbumHost } from './albumAccess';

const maxRequestSize = 41 * 1024 * 1024; // 40 MiB of images plus form fields and multipart headers.

export class UploadError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

export function isLocalEditor(req: Request) {
  try {
    const origin = new URL(req.headers.get('origin') || '');
    return isLocalAlbumHost(origin.host)
      && origin.host === req.headers.get('host')?.toLowerCase()
      && origin.protocol === new URL(req.url).protocol;
  } catch {
    return false;
  }
}

export async function readUploadForm(req: Request) {
  const contentType = req.headers.get('content-type') || '';
  if (!/^multipart\/form-data\s*;/i.test(contentType) || !req.body) {
    throw new UploadError('请选择文件或填写内容后再提交。', 415);
  }
  if (Number(req.headers.get('content-length')) > maxRequestSize) {
    throw new UploadError('每次上传的照片总大小不能超过 40 MB。', 413);
  }

  let size = 0;
  const boundedBody = req.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      size += chunk.byteLength;
      if (size > maxRequestSize) throw new UploadError('每次上传的照片总大小不能超过 40 MB。', 413);
      controller.enqueue(chunk);
    },
  }));
  try {
    return await new Response(boundedBody, { headers: { 'Content-Type': contentType } }).formData();
  } catch (error) {
    if (error instanceof UploadError) throw error;
    throw new UploadError('提交内容不完整，请重试。');
  }
}

export function textField(form: FormData, name: string, limit: number) {
  const field = form.get(name) ?? '';
  if (typeof field !== 'string' || field.length > limit) {
    throw new UploadError('填写的内容过长或格式不正确。');
  }
  return field.trim();
}

export function imageExtension(bytes: Buffer) {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg' as const;
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png' as const;
  if (['GIF87a', 'GIF89a'].includes(bytes.toString('ascii', 0, 6))) return 'gif' as const;
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'webp' as const;
  throw new UploadError('请选择 JPG、PNG、WebP 或 GIF 格式的图片。', 415);
}
