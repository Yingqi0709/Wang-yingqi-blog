import { revalidatePath } from 'next/cache';
import { imageExtension, isLocalEditor, readUploadForm, textField, UploadError } from '../../../lib/localUpload';
import { publicationId, savePublication } from '../../../lib/publicationStore';

export async function POST(request: Request) {
  if (!isLocalEditor(request)) return Response.json({ error: '请从本机打开博客后发表。' }, { status: 403 });
  try {
    const form = await readUploadForm(request);
    const kind = textField(form, 'kind', 7);
    if (kind !== 'moment' && kind !== 'chatter') throw new UploadError('请选择要发表的内容类型。');
    const requestId = textField(form, 'requestId', 36);
    if (!publicationId.test(requestId)) throw new UploadError('发布编号无效，请重新打开编辑窗口。');
    const isMoment = kind === 'moment';
    const body = form.get('body') ?? '';
    if (typeof body !== 'string' || body.length > (isMoment ? 5000 : 50000)) throw new UploadError('正文过长或格式不正确。');
    const location = isMoment ? textField(form, 'location', 100) : '';
    const title = isMoment ? '' : textField(form, 'title', 120);
    const mood = isMoment ? '' : textField(form, 'mood', 60);
    const tagText = isMoment ? '' : textField(form, 'tags', 500);
    const tags = Array.from(new Set(tagText.split(/[,，、]/).map(tag => tag.trim()).filter(Boolean)));
    if (tags.length > 10 || tags.some(tag => tag.length > 32)) throw new UploadError('最多填写 10 个标签，每个标签最多 32 个字符。');

    const uploads = form.getAll('files');
    if (uploads.length > (isMoment ? 9 : 1)) throw new UploadError(isMoment ? '每条说说最多添加 9 张图片。' : '请选择一张讨论封面。');
    if (isMoment && !body.trim() && !uploads.length) throw new UploadError('请写点文字或添加配图。');
    if (!isMoment && (!title || !body.trim())) throw new UploadError('请填写讨论标题和正文。');
    const files = [];
    let totalBytes = 0;
    for (const file of uploads) {
      if (typeof file === 'string' || !file.size) throw new UploadError('请选择有效的图片文件。');
      if (file.size > 12 * 1024 * 1024) throw new UploadError('单张图片不能超过 12 MB。', 413);
      totalBytes += file.size;
      if (totalBytes > 40 * 1024 * 1024) throw new UploadError('图片总大小不能超过 40 MB。', 413);
      const bytes = Buffer.from(await file.arrayBuffer());
      files.push({ extension: imageExtension(bytes), bytes });
    }
    const slug = await savePublication({ kind, requestId, title, body, location, tags, mood, files });
    revalidatePath(isMoment ? '/moments' : '/chatter');
    revalidatePath('/about');
    if (!isMoment) {
      revalidatePath('/');
      revalidatePath('/chatter/[slug]', 'page');
    }
    return Response.json({ slug }, { status: 201 });
  } catch (error) {
    if (error instanceof UploadError) return Response.json({ error: error.message }, { status: error.status });
    console.error('发表失败', error);
    return Response.json({ error: '发表失败，请稍后再试。' }, { status: 500 });
  }
}
