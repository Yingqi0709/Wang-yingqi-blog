"use client";

import Image from 'next/image';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Album } from '../../data/albums';

type UploadFormProps = {
  albums: Album[];
  initialAlbumId: string | null;
  onSaved: (album: Album) => void;
  onCancel: () => void;
};

type SelectedPhoto = { file: File; preview: string; caption: string };
const fieldClass = 'mt-1.5 w-full rounded-xl border border-slate-300/80 bg-white/80 px-3 py-2.5 text-base font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-900/80 dark:text-white';
const megabyte = 1024 * 1024;

function localDate() {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
}

export default function AlbumUploadForm({ albums, initialAlbumId, onSaved, onCancel }: UploadFormProps) {
  const [albumId, setAlbumId] = useState(initialAlbumId ?? '');
  const [photos, setPhotos] = useState<SelectedPhoto[]>([]);
  const [cover, setCover] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const urls = useRef(new Set<string>());
  const destination = useRef<HTMLSelectElement>(null);
  const submitting = useRef(false);
  const requestId = useRef('');

  useEffect(() => {
    destination.current?.focus();
    const previews = urls.current;
    return () => previews.forEach(url => URL.revokeObjectURL(url));
  }, []);

  function addPhotos(files: File[]) {
    if (!files.length) return;
    const allFiles = [...photos.map(photo => photo.file), ...files];
    const unsupported = files.find(file => !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type));
    if (unsupported) return setError(`“${unsupported.name}”格式不支持，请选择 JPG、PNG、WebP 或 GIF 图片。`);
    if (allFiles.length > 20) return setError('每次最多上传 20 张照片，可以分批添加。');
    const oversized = files.find(file => file.size > 12 * megabyte);
    if (oversized) return setError(`“${oversized.name}”超过 12 MB，请压缩后重新选择。`);
    if (allFiles.reduce((size, file) => size + file.size, 0) > 40 * megabyte) return setError('本次照片共超过 40 MB，请分批添加。');
    const added = files.map(file => {
      const preview = URL.createObjectURL(file);
      urls.current.add(preview);
      return { file, preview, caption: '' };
    });
    setPhotos([...photos, ...added]);
    requestId.current = '';
    if (!cover) setCover(added[0].preview);
    setError('');
  }

  function removePhoto(preview: string) {
    const remaining = photos.filter(photo => photo.preview !== preview);
    setPhotos(remaining);
    requestId.current = '';
    if (preview === cover) setCover(remaining[0]?.preview ?? '');
    urls.current.delete(preview);
    URL.revokeObjectURL(preview);
    setError('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    if (!photos.length) return setError('请先选择至少一张照片。');
    const data = new FormData(event.currentTarget);
    if (!albumId && !String(data.get('title') ?? '').trim()) return setError('请填写相册名称。');
    if (!requestId.current) requestId.current = crypto.randomUUID();
    data.set('requestId', requestId.current);
    photos.forEach(({ file, caption }) => {
      data.append('photos', file);
      data.append('captions', caption.trim());
    });
    if (!albumId) data.set('coverIndex', String(photos.findIndex(photo => photo.preview === cover)));
    submitting.current = true;
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/albums', { method: 'POST', body: data });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.album?.id) {
        throw new Error(result?.error || (response.status === 413 ? '本次上传过大，请分批添加。' : '上传失败，请再试一次。'));
      }
      onSaved(result.album);
    } catch (cause) {
      setError(cause instanceof TypeError ? '无法连接到博客，请检查连接后重试。' : cause instanceof Error ? cause.message : '上传失败，请再试一次。');
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} onChange={() => { requestId.current = ''; }} aria-label="上传照片" aria-busy={saving} className="mb-10 rounded-3xl border border-white/60 bg-white/85 p-5 text-slate-800 shadow-xl backdrop-blur-xl dark:border-white/15 dark:bg-slate-800/90 dark:text-slate-100 sm:p-8">
      <h2 className="mb-5 text-2xl font-bold">上传照片</h2>
      <fieldset disabled={saving} className="min-w-0 space-y-5">
        <label className="block text-sm font-bold">
          保存到
          <select ref={destination} name="albumId" value={albumId} onChange={event => { setAlbumId(event.target.value); setError(''); }} className={fieldClass}>
            <option value="">新建相册</option>
            {albums.map(album => <option key={album.id} value={album.id}>{album.title}</option>)}
          </select>
        </label>
        {!albumId && (
          <>
            <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
              <label className="block text-sm font-bold">相册名称
                <input name="title" required maxLength={120} className={fieldClass} placeholder="例如：校园春日" />
              </label>
              <label className="block min-w-0 text-sm font-bold">相册日期
                <input type="date" name="date" defaultValue={localDate()} required className={fieldClass} />
              </label>
            </div>
            <label className="block text-sm font-bold">相册描述（选填）
              <textarea name="description" rows={2} maxLength={1000} className={fieldClass} placeholder="写下这组照片的故事" />
            </label>
          </>
        )}
        <div>
          <label className="block text-sm font-bold">选择照片
            <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" aria-describedby="album-file-help"
              className="mt-2 block w-full rounded-xl border border-dashed border-indigo-300 bg-indigo-50/50 p-3 text-sm font-normal file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-indigo-600 file:px-4 file:py-2 file:font-bold file:text-white dark:border-indigo-400/40 dark:bg-indigo-950/40"
              onChange={event => { addPhotos(Array.from(event.target.files ?? [])); event.target.value = ''; }} />
          </label>
          <p id="album-file-help" className="mt-2 text-xs text-slate-600 dark:text-slate-300">支持 JPG、PNG、WebP 和 GIF。每次最多 20 张，单张最多 12 MB，总计最多 40 MB。</p>
        </div>
        {photos.length > 0 && (
          <ul className="grid gap-3 md:grid-cols-2">
            {photos.map((photo, index) => (
              <li key={photo.preview} className="flex min-w-0 gap-3 rounded-2xl border border-slate-200 bg-white/60 p-3 dark:border-white/10 dark:bg-slate-900/50">
                <Image unoptimized src={photo.preview} alt={photo.file.name} width={80} height={80} className="h-20 w-20 shrink-0 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium" title={photo.file.name}>{photo.file.name}</p>
                  <input aria-label={`第 ${index + 1} 张照片说明`} placeholder="照片说明（选填）" maxLength={500} value={photo.caption} className={fieldClass}
                    onChange={event => setPhotos(photos.map(item => item.preview === photo.preview ? { ...item, caption: event.target.value } : item))} />
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    {!albumId && <label className="flex cursor-pointer items-center gap-1.5"><input type="radio" name="coverChoice" value={index} checked={cover === photo.preview} onChange={() => setCover(photo.preview)} className="accent-indigo-600" />相册封面</label>}
                    <button type="button" onClick={() => removePhoto(photo.preview)} aria-label={`移除第 ${index + 1} 张照片`} className="ml-auto px-1 py-1 text-slate-600 hover:text-red-600 dark:text-slate-300">移除</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        {error && <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">{error}</p>}
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onCancel} className="rounded-full border border-slate-300 px-5 py-2.5 text-sm font-bold hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-700">取消</button>
          <button type="submit" className="rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-md hover:bg-indigo-700 disabled:opacity-60">
            {saving ? '正在保存…' : albumId ? '上传到相册' : '创建相册并上传'}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
