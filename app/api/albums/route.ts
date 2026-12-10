import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { isLocalEditor, readUploadForm, UploadError, textField, imageExtension } from '../../../lib/localUpload';
import { AlbumNotFoundError, saveAlbumUpload } from '../../../lib/albumStore';

const MiB = 1024 * 1024;
const maxPhotoSize = 12 * MiB;
const maxPhotosSize = 40 * MiB;

export async function POST(req: Request) {
  if (!isLocalEditor(req)) {
    return Response.json({ error: '请从本机打开博客照片墙后上传。' }, { status: 403 });
  }
  try {
    const form = await readUploadForm(req);
    const albumId = textField(form, 'albumId', 160);
    const title = textField(form, 'title', 120);
    const description = textField(form, 'description', 1000);
    const date = textField(form, 'date', 10);
    const requestId = textField(form, 'requestId', 36) || randomUUID();
    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(requestId)) {
      throw new UploadError('本次上传的编号无效，请重新提交。');
    }
    if (!albumId) {
      if (!title) throw new UploadError('请填写相册名称。');
      const day = new Date(date + 'T00:00:00Z');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date) {
        throw new UploadError('请选择有效的相册日期。');
      }
    }

    const files = form.getAll('photos');
    const captions = form.getAll('captions');
    if (files.length < 1 || files.length > 20) throw new UploadError('每次请选择 1 至 20 张照片。');
    if (captions.length && captions.length !== files.length) throw new UploadError('照片与说明的数量不一致。');
    const coverIndex = Number(textField(form, 'coverIndex', 3) || 0);
    if (!Number.isInteger(coverIndex) || coverIndex < 0 || coverIndex >= files.length) {
      throw new UploadError('请选择一张已上传的照片作为封面。');
    }
    let totalSize = 0;
    const photos = [];
    for (const [index, file] of files.entries()) {
      if (typeof file === 'string' || !file.size) throw new UploadError('请选择有效的照片文件。');
      if (file.size > maxPhotoSize) throw new UploadError('单张照片不能超过 12 MB。', 413);
      totalSize += file.size;
      if (totalSize > maxPhotosSize) throw new UploadError('每次上传的照片总大小不能超过 40 MB。', 413);
      const caption = captions[index] ?? '';
      if (typeof caption !== 'string' || caption.length > 500) throw new UploadError('照片说明最多可填写 500 个字符。');
      const bytes = Buffer.from(await file.arrayBuffer());
      photos.push({ bytes, caption: caption.trim(), extension: imageExtension(bytes) });
    }

    const album = await saveAlbumUpload({ albumId, title, description, date, coverIndex, photos, requestId });
    revalidatePath('/photowall');
    revalidatePath('/');
    return Response.json({ album }, { status: albumId ? 200 : 201 });
  } catch (error) {
    if (error instanceof UploadError) return Response.json({ error: error.message }, { status: error.status });
    if (error instanceof AlbumNotFoundError) return Response.json({ error: '找不到这个相册，请刷新后再试。' }, { status: 404 });
    console.error('保存相册失败', error);
    return Response.json({ error: '相册保存失败，请稍后重试。' }, { status: 500 });
  }
}
