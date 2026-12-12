'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Check, Copy, Link2 } from 'lucide-react';
import { copyText } from '@/lib/copyText';
import { siteConfig } from '@/siteConfig';
import glass from '@/components/LiquidGlassButton.module.css';
import FriendFields from './FriendFields';
import FriendInvite from './FriendInvite';
import { applyForLink } from './actions';

const panel = 'rounded-3xl border border-white/55 bg-white/55 shadow-xl backdrop-blur-xl dark:border-white/15 dark:bg-slate-800/50';

export default function FriendsBoard({ siteUrl, showManage }: { siteUrl: string; showManage: boolean }) {
  const [copyMessage, setCopyMessage] = useState('');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const avatar = new URL(siteConfig.avatarUrl, siteUrl).href;
  const card = `名称：${siteConfig.title}\n站主：${siteConfig.authorName}\n简介：${siteConfig.bio}\n链接：${siteUrl}\n头像：${avatar}`;
  async function copy() {
    setCopyMessage(await copyText(card) ? '名片已复制' : '请选中上方名片并复制');
  }
  return <div className="mt-14 md:mt-20">
    <FriendInvite siteUrl={siteUrl} />
    <section id="exchange" className={`${panel} mx-auto mt-6 max-w-3xl scroll-mt-24 p-6 sm:p-8`}>
      <h2 className="flex items-center gap-3 text-2xl"><Link2 size={22} aria-hidden="true" />交换友链</h2>
      <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">你也有博客？复制下面的名片放到你的友链页，再提交你的站点。站主通过申请后，大家就能从这里访问你的博客。</p>
      <pre className="my-5 rounded-2xl border border-white/25 bg-white/35 p-4 text-sm leading-7 whitespace-pre-wrap break-words select-all dark:bg-slate-950/35">{card}</pre>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={copy} className={glass.button}>{copyMessage === '名片已复制' ? <Check size={16} /> : <Copy size={16} />}复制本站名片</button>
        <button type="button" aria-expanded={open} aria-controls="friend-application" onClick={() => { setOpen(!open); setMessage(''); }} className={glass.button}>申请友链</button>
        <span role="status" className="text-sm">{copyMessage}</span>
      </div>
      <form id="friend-application" hidden={!open} className="mt-6 border-t border-white/25 pt-6"
        onSubmit={async event => {
          event.preventDefault();
          const form = event.currentTarget;
          setBusy(true); setMessage('');
          try {
            const result = await applyForLink(new FormData(form));
            setMessage(result.message);
            if (result.ok) { form.reset(); setOpen(false); }
          } catch { setMessage('提交失败，请重试。'); }
          finally { setBusy(false); }
        }}>
        <FriendFields />
        <button disabled={busy} className={`${glass.button} mt-4`}>{busy ? '正在提交…' : '提交申请'}</button>
      </form>
      <p role="status" className="mt-2 text-sm">{message}</p>
    </section>
    {showManage && <div className="mx-auto mt-4 max-w-3xl text-right"><Link href="/friends/manage" className="text-xs underline underline-offset-4">站主管理</Link></div>}
  </div>;
}
