"use client";

import Image from 'next/image';
import Link from 'next/link';
import { Check, ImagePlus, LoaderCircle, PenLine, Send, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import glass from './LiquidGlassButton.module.css';
import styles from './PublishComposer.module.css';

type Props = { kind: 'moment' | 'chatter'; onPublished: () => void };
type Attachment = { file: File; url: string };
const megabyte = 1024 * 1024;

export default function PublishComposer({ kind, onPublished }: Props) {
  const isMoment = kind === 'moment';
  const label = isMoment ? '发表说说' : '发表讨论';
  const dialog = useRef<HTMLDialogElement>(null);
  const firstField = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const requestId = useRef('');
  const submitting = useRef(false);
  const previews = useRef(new Set<string>());
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [error, setError] = useState('');
  const [published, setPublished] = useState('');
  const [saving, setSaving] = useState(false);
  const dialogId = useId();

  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach(url => URL.revokeObjectURL(url));
  }, []);

  function release(url: string) {
    URL.revokeObjectURL(url);
    previews.current.delete(url);
  }

  function addFiles(files: File[]) {
    if (!files.length) return;
    const previous = isMoment ? attachments : [];
    const all = [...previous.map(item => item.file), ...files];
    const invalid = files.find(file => !/\.(jpe?g|png|gif|webp)$/i.test(file.name) &&
      !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type));
    if (invalid) return setError('请选择 JPG、PNG、WebP 或 GIF 图片。');
    if (all.length > (isMoment ? 9 : 1)) return setError(isMoment ? '一条说说最多可以配 9 张图。' : '请选择一张讨论封面。');
    if (files.some(file => !file.size || file.size > 12 * megabyte)) return setError('图片不能为空，单张最大 12 MB。');
    if (all.reduce((size, file) => size + file.size, 0) > 40 * megabyte) return setError('配图总大小超过 40 MB，请减少图片后再试。');
    if (!isMoment) attachments.forEach(item => release(item.url));
    const selected = files.map(file => {
      const url = URL.createObjectURL(file);
      previews.current.add(url);
      return { file, url };
    });
    setAttachments([...previous, ...selected]);
    requestId.current = '';
    setError('');
  }

  function openEditor() {
    setPublished('');
    setError('');
    dialog.current?.showModal();
    firstField.current?.focus({ preventScroll: true });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const body = String(data.get('body') ?? '').trim();
    if (!body && (!isMoment || !attachments.length)) return setError(isMoment ? '写点文字，或添加至少一张图片。' : '请填写讨论正文。');
    if (!isMoment && !String(data.get('title') ?? '').trim()) return setError('请填写讨论标题。');
    const tags = String(data.get('tags') ?? '').split(/[,，、]/).map(tag => tag.trim()).filter(Boolean);
    if (tags.length > 10 || tags.some(tag => tag.length > 32)) return setError('最多填写 10 个标签，每个标签最多 32 个字符。');
    if (!requestId.current) requestId.current = crypto.randomUUID();
    data.set('requestId', requestId.current);
    data.set('kind', kind);
    attachments.forEach(item => data.append('files', item.file));
    submitting.current = true;
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/publications', { method: 'POST', body: data });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.slug) throw new Error(result?.error || '发表失败，请稍后重试。');
      dialog.current?.close();
      form.reset();
      attachments.forEach(item => release(item.url));
      setAttachments([]);
      requestId.current = '';
      setPublished(result.slug);
      onPublished();
    } catch (cause) {
      setError(cause instanceof TypeError ? '连接中断，请检查网络后重试。' : cause instanceof Error ? cause.message : '发表失败，请重试。');
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <div className={styles.wrapper}>
      <button type="button" className={glass.button} aria-haspopup="dialog" aria-controls={dialogId} onClick={openEditor}>
        <PenLine size={17} aria-hidden="true" />{label}
      </button>
      {published && <p role="status" className={styles.success}><Check size={15} aria-hidden="true" />
        {isMoment ? '说说已发表' : <>讨论已发表 <Link href={'/chatter/' + encodeURIComponent(published)}>查看讨论</Link></>}
      </p>}
      <dialog id={dialogId} ref={dialog} aria-labelledby={dialogId + '-title'} className={styles.dialog}
        onCancel={event => { if (submitting.current) event.preventDefault(); }}>
        <header className={styles.header}>
          <span className={styles.ink}><PenLine size={21} aria-hidden="true" /></span>
          <h2 id={dialogId + '-title'}>{label}</h2>
          <button type="button" disabled={saving} aria-label="关闭发表窗口" className={styles.close} onClick={() => dialog.current?.close()}><X size={19} /></button>
        </header>
        <form onSubmit={submit} onChange={() => { requestId.current = ''; }} aria-busy={saving}>
          <fieldset className={styles.fields} disabled={saving}>
            {!isMoment && <label className={styles.label}>讨论标题
              <input ref={element => { firstField.current = element; }} name="title" maxLength={120} required placeholder="为这篇讨论起个标题" />
            </label>}
            <label className={styles.label}>
              <span className={styles.labelLine}>{isMoment ? '说说内容' : '讨论正文'}{!isMoment && <small>支持 Markdown</small>}</span>
              <textarea ref={element => { if (isMoment) firstField.current = element; }} name="body" required={!isMoment}
                maxLength={isMoment ? 5000 : 50000} rows={isMoment ? 4 : 6} placeholder={isMoment ? '记录此刻的心情…' : '写下你的观点、观后感或想聊的话题…'} />
            </label>
            {isMoment ? <label className={styles.label}>地点<span className={styles.optional}>选填</span>
              <input name="location" maxLength={100} placeholder="例如：江西省 赣州市" />
            </label> : <div className={styles.pair}>
              <label className={styles.label}>标签<span className={styles.optional}>选填</span>
                <input name="tags" maxLength={330} placeholder="用逗号分隔，如 国漫，日常" />
              </label>
              <label className={styles.label}>心情<span className={styles.optional}>选填</span>
                <input name="mood" maxLength={60} placeholder="例如：意犹未尽" />
              </label>
            </div>}
            <div>
              <div className={styles.mediaHead}>
                <span>{isMoment ? '配图' : '讨论封面'}<span className={styles.optional}>选填</span></span>
                <span className={styles.hint}>{isMoment ? '最多 9 张' : '1 张图片'} · 单张 12 MB 以内</span>
              </div>
              <label className={styles.filePicker}>
                <ImagePlus aria-hidden="true" size={18} />{isMoment ? '添加图片' : attachments.length ? '更换封面' : '选择封面'}
                <input type="file" multiple={isMoment} aria-label={isMoment ? '添加图片' : '选择封面'} accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={event => { addFiles(Array.from(event.target.files ?? [])); event.target.value = ''; }} />
              </label>
              {!!attachments.length && <ul className={styles.previews}>{attachments.map(({ file, url }) => (
                <li key={url}><Image src={url} alt={file.name} width={72} height={72} unoptimized />
                  <button type="button" aria-label={'移除 ' + file.name} onClick={() => {
                    setAttachments(attachments.filter(item => item.url !== url));
                    release(url);
                    requestId.current = '';
                    setError('');
                  }}><X size={13} /></button>
                </li>
              ))}</ul>}
            </div>
          </fieldset>
          {error && <p role="alert" className={styles.error}>{error}</p>}
          <footer className={styles.footer}>
            <button type="button" disabled={saving} className={styles.cancel} onClick={() => dialog.current?.close()}>取消</button>
            <button type="submit" disabled={saving} className={styles.submit}>
              {saving ? <LoaderCircle size={16} className={styles.spin} /> : <Send size={16} />}{saving ? '正在发表…' : label}
            </button>
          </footer>
        </form>
      </dialog>
    </div>
  );
}
