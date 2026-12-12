'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { Copy, Mail } from 'lucide-react';
import BackButton from '@/components/BackButton';
import glass from '@/components/LiquidGlassButton.module.css';
import { friendsData, type FriendLink } from '@/data/friends';
import { copyText } from '@/lib/copyText';
import { siteConfig } from '@/siteConfig';

const application = ['站名：', '博客网址：', '一句话简介：', '头像链接（选填）：'].join('\n');
const cardClass = 'group block h-full rounded-3xl border border-white/50 bg-white/65 p-5 shadow-lg backdrop-blur-xl transition duration-300 hover:border-indigo-400/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-500 motion-safe:hover:-translate-y-1 md:p-6 md:shadow-xl dark:border-white/10 dark:bg-slate-800/60';

function BlogCard({ blog, owner = false }: { blog: FriendLink; owner?: boolean }) {
  const [failedAvatar, setFailedAvatar] = useState<string>();
  const content = (
    <>
      <div className="mb-4 flex items-center gap-4 md:gap-5">
        <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-tr from-indigo-600 to-purple-500 p-[3px] shadow-md md:size-16 md:p-1">
          <span className="relative grid size-full place-items-center overflow-hidden rounded-full bg-indigo-50 font-serif text-lg font-bold text-indigo-700 md:text-2xl">
            {Array.from(blog.name.trim())[0]}
            {blog.avatar && blog.avatar !== failedAvatar && (
              <Image src={blog.avatar} alt="" width={64} height={64} unoptimized
                className="absolute inset-0 size-full rounded-full object-cover"
                onError={() => setFailedAvatar(blog.avatar)} />
            )}
          </span>
        </span>
        <div className="min-w-0">
          <h2 title={blog.name} className="truncate font-serif text-lg font-bold text-slate-900 transition-colors group-hover:text-indigo-700 md:text-xl dark:text-white dark:group-hover:text-indigo-300">{blog.name}</h2>
          <span className="mt-1 flex items-center gap-1.5 text-xs font-bold tracking-widest text-indigo-700 dark:text-indigo-300">
            <span aria-hidden="true" className="size-2 rounded-full bg-indigo-500" />{owner ? '站主' : '博友'}
          </span>
        </div>
      </div>
      <p className="line-clamp-3 font-serif text-sm leading-relaxed break-words text-slate-700 dark:text-slate-300">{blog.description}</p>
    </>
  );
  return owner ? <Link href="/" className={cardClass}>{content}</Link> : (
    <a href={blog.url} target="_blank" rel="noopener noreferrer" className={cardClass}>{content}</a>
  );
}

export default function DirectoryWall({ siteUrl }: { siteUrl: string }) {
  const [copyStatus, setCopyStatus] = useState('');
  const owner = { name: siteConfig.authorName, url: siteUrl, description: siteConfig.bio, avatar: siteConfig.avatarUrl };
  const ownCard = ['站名：' + siteConfig.title, '博客网址：' + siteUrl, '一句话简介：' + owner.description,
    '头像链接：' + new URL(owner.avatar, siteUrl).href].join('\n');
  const mailUrl = 'mailto:' + siteConfig.social.email + '?subject=' + encodeURIComponent('友链申请') + '&body=' + encodeURIComponent(application);
  async function copy(value: string, label: string) {
    if (await copyText(value)) setCopyStatus(label + '已复制');
    else window.prompt('请手动复制' + label, value);
  }
  return (
    <>
      <section aria-labelledby="directory-title">
        <div className="mb-4 md:mb-6"><BackButton /></div>
        <header className="mb-8 md:mb-12">
          <h1 id="directory-title" className="mb-2 font-serif text-3xl font-black tracking-widest drop-shadow-sm md:mb-4 md:text-4xl">云端引力</h1>
          <p className="font-serif text-sm leading-relaxed text-slate-700 md:text-base dark:text-slate-300">那些散落在赛博宇宙各处的有趣灵魂与神经节点。</p>
        </header>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
          <li className="min-w-0"><BlogCard blog={owner} owner /></li>
          {friendsData.map(blog => <li key={blog.url} className="min-w-0"><BlogCard blog={blog} /></li>)}
        </ul>
      </section>
      <section aria-labelledby="exchange-title" className="mt-10 rounded-3xl border border-white/50 bg-white/60 p-6 shadow-lg backdrop-blur-xl md:mt-14 md:p-8 dark:border-white/10 dark:bg-slate-800/60">
        <h2 id="exchange-title" className="font-serif text-xl font-bold md:text-2xl">交换友链</h2>
        <p className="mt-3 text-sm leading-7 text-slate-700 dark:text-slate-300">
          把你的博客资料发到 <a href={mailUrl} className="break-all font-semibold text-indigo-700 underline underline-offset-4 dark:text-indigo-300">{siteConfig.social.email}</a>，收到后我会去逛逛你的博客，手动收录名片。也欢迎把本站加到你的友链里。
        </p>
        <pre className="my-4 select-all rounded-2xl bg-white/50 p-4 text-sm leading-7 dark:bg-slate-950/40">{application}</pre>
        <div className="flex flex-wrap gap-3">
          <a href={mailUrl} className={glass.button}><Mail size={16} aria-hidden="true" />发邮件申请</a>
          <button type="button" className={glass.button} onClick={() => copy(application, '申请格式')}><Copy size={16} aria-hidden="true" />复制申请格式</button>
          <button type="button" className={glass.button} onClick={() => copy(ownCard, '本站名片')}><Copy size={16} aria-hidden="true" />复制本站名片</button>
        </div>
        <p role="status" className="mt-2 text-sm font-medium text-indigo-700 empty:hidden dark:text-indigo-300">{copyStatus}</p>
      </section>
    </>
  );
}
