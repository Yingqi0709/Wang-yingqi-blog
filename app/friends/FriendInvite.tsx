'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChevronDown, Copy, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { copyText } from '@/lib/copyText';
import glass from '@/components/LiquidGlassButton.module.css';

export default function FriendInvite({ siteUrl }: { siteUrl: string }) {
  const friendsUrl = new URL('/friends', siteUrl).href;
  const [message, setMessage] = useState('');
  async function copy(value: string, label: string) {
    const ok = await copyText(value);
    setMessage(ok ? label + '已复制' : '请选中' + label + '手动复制，手机上可以长按。');
  }
  return <section id="friend-invite" className="mx-auto mb-6 max-w-3xl scroll-mt-24 overflow-hidden rounded-3xl border border-white/55 bg-white/55 shadow-xl backdrop-blur-xl dark:border-white/15 dark:bg-slate-800/50">
    <div className="p-6 sm:p-8">
      <h1 className="text-2xl font-black">友链</h1>
      <p className="my-4 text-sm leading-6 text-slate-700 dark:text-slate-300">想在本站写博客、加好友或留言？去博友社区找朋友。</p>
      <Link href="/community" className={glass.button}>进入博友社区 <ArrowUpRight size={16} /></Link>
    </div>
    <div className="border-t border-white/40 px-6 py-5 dark:border-white/10 sm:px-8">
      <h2 className="text-lg">分享博客</h2>
      <div className="mt-3 flex flex-wrap gap-3">
        <button type="button" className={glass.button} onClick={() => void copy(siteUrl, '首页链接')}><Copy size={15} />复制首页链接</button>
        <button type="button" className={glass.button} onClick={() => void copy(friendsUrl, '友链页链接')}><Copy size={15} />复制友链页链接</button>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
        <a className="inline-flex items-center gap-1 break-all underline underline-offset-2" href={siteUrl}>{siteUrl}<ArrowUpRight size={12} /></a>
        <a className="inline-flex items-center gap-1 break-all underline underline-offset-2" href={friendsUrl}>{friendsUrl}<ArrowUpRight size={12} /></a>
      </div>
      <details className="group mt-4">
        <summary className="flex w-fit cursor-pointer list-none items-center gap-2 rounded-md py-1 text-sm font-bold"><QrCode size={16} />扫码打开博客<ChevronDown size={14} className="transition-transform group-open:rotate-180" /></summary>
        <QRCodeSVG value={siteUrl} size={152} marginSize={4} level="M" title="博客首页二维码" className="mt-3" />
      </details>
      <p role="status" aria-live="polite" className="text-sm text-indigo-700 dark:text-indigo-200">{message}</p>
    </div>
  </section>;
}
