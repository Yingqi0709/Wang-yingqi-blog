'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Copy, Link2 } from 'lucide-react';
import type { Friend } from '@/lib/friendLinks';
import { isLocalAlbumHost } from '@/lib/albumAccess';
import { siteConfig } from '@/siteConfig';
import glass from '@/components/LiquidGlassButton.module.css';
import BackButton from '@/components/BackButton';
import FriendFields from './FriendFields';
import { applyForLink } from './actions';

const panel = 'rounded-3xl border border-white/55 bg-white/55 shadow-xl backdrop-blur-xl dark:border-white/15 dark:bg-slate-800/50';

function FriendCard({ friend }: { friend: Friend }) {
  const [broken, setBroken] = useState(false);
  return <a href={friend.url} target="_blank" rel="noopener noreferrer" className={`${panel} group relative flex min-w-0 flex-col gap-4 overflow-hidden p-6 transition-transform duration-300 hover:-translate-y-1 focus-visible:outline-indigo-400`}>
    <span className="pointer-events-none absolute -right-8 -bottom-12 h-32 w-32 rounded-full bg-indigo-400/20 blur-2xl transition-opacity group-hover:opacity-100 opacity-0" />
    <span className="flex items-center gap-4">
      <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-tr from-indigo-400/60 to-purple-400/40 p-[3px] text-xl font-bold shadow-sm">
        {friend.avatar && !broken ? <Image alt="" src={friend.avatar} unoptimized width={64} height={64} onError={() => setBroken(true)} referrerPolicy="no-referrer" className="size-full rounded-full object-cover transition-transform duration-700 motion-safe:group-hover:rotate-[360deg]" /> : friend.name.slice(0, 1)}
      </span>
      <span className="min-w-0 flex-1"><span className="block truncate text-lg font-bold">{friend.name}</span><span className="mt-1 block truncate text-xs text-indigo-700 dark:text-indigo-300">{new URL(friend.url).hostname}</span></span>
      <ArrowUpRight size={16} aria-hidden="true" />
    </span>
    <span className="relative break-words text-sm leading-6 text-slate-700 dark:text-slate-300">{friend.description}</span>
  </a>;
}

export default function FriendsBoard({ friends }: { friends: Friend[] }) {
  const [address, setAddress] = useState('');
  const [copyMessage, setCopyMessage] = useState('');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    const configured = process.env.NEXT_PUBLIC_SITE_URL || '';
    const host = window.location;
    setAddress(configured || (isLocalAlbumHost(host.host) ? '' : host.origin));
  }, []);
  const avatar = address ? new URL(siteConfig.avatarUrl, address).href : '（填写博客的公开头像地址）';
  const card = `名称：${siteConfig.title}\n站主：${siteConfig.authorName}\n简介：${siteConfig.bio}\n链接：${address || '（填写博客的公网网址）'}\n头像：${avatar}`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(card);
      setCopyMessage('名片已复制');
    } catch {
      setCopyMessage('请选中上方名片并复制');
    }
  }
  return <main className="relative z-10 mx-auto max-w-5xl px-5 pt-24 pb-20 text-slate-900 sm:px-10 dark:text-white">
    <BackButton />
    {friends.length > 0 && <section aria-label="友情链接" className="mb-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {friends.map(friend => <FriendCard key={friend.id} friend={friend} />)}
    </section>}
    <section className={`${panel} mx-auto max-w-3xl p-6 sm:p-8`}>
      <h1 className="flex items-center gap-3 text-2xl"><Link2 size={22} aria-hidden="true" />交换友链</h1>
      <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">把本站名片放到你的博客，再提交你的站点信息。审核通过后，就能从这里去你家串门。</p>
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
    <div className="mx-auto mt-4 max-w-3xl text-right"><Link href="/friends/manage" className="text-xs underline underline-offset-4">站主管理</Link></div>
  </main>;
}
