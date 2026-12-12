'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import BackButton from '@/components/BackButton';

type DirectoryCard = {
  id: string;
  kind: 'owner' | 'member' | 'external';
  name: string;
  description: string;
  href: string;
  avatar?: string | null;
};

const roles = { owner: '站主', member: '博友', external: '友链' };

function Avatar({ name, avatar }: Pick<DirectoryCard, 'name' | 'avatar'>) {
  const [failedUrl, setFailedUrl] = useState<string>();
  return (
    <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-tr from-indigo-600 to-purple-500 p-[3px] shadow-md md:size-16 md:p-1">
      <span className="relative grid size-full place-items-center overflow-hidden rounded-full bg-indigo-50 font-serif text-lg font-bold text-indigo-700 md:text-2xl">
        {Array.from(name.trim())[0]}
        {avatar && avatar !== failedUrl && (
          <Image src={avatar} alt="" width={64} height={64} unoptimized
            className="absolute inset-0 size-full rounded-full object-cover"
            onError={() => setFailedUrl(avatar)} />
        )}
      </span>
    </span>
  );
}

export default function DirectoryWall({ cards, children }: { cards: DirectoryCard[]; children: ReactNode }) {
  return (
    <section aria-labelledby="directory-title">
      <div className="mb-4 md:mb-6"><BackButton /></div>
      <header className="mb-8 md:mb-12">
        <h1 id="directory-title" className="mb-2 font-serif text-3xl font-black tracking-widest drop-shadow-sm md:mb-4 md:text-4xl">云端引力</h1>
        <p className="font-serif text-sm leading-relaxed text-slate-700 md:text-base dark:text-slate-300">那些散落在赛博宇宙各处的有趣灵魂与神经节点。</p>
        {children}
      </header>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
        {cards.map(card => (
          <li key={card.id} className="min-w-0">
            <Link href={card.href} target={card.kind === 'external' ? '_blank' : undefined}
              rel={card.kind === 'external' ? 'noopener noreferrer' : undefined}
              className="group block h-full rounded-3xl border border-white/50 bg-white/65 p-5 shadow-lg backdrop-blur-xl transition duration-300 hover:border-indigo-400/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-500 motion-safe:hover:-translate-y-1 md:p-6 md:shadow-xl dark:border-white/10 dark:bg-slate-800/60">
              <div className="mb-4 flex items-center gap-4 md:gap-5">
                <Avatar name={card.name} avatar={card.avatar} />
                <div className="min-w-0">
                  <h2 title={card.name} className="truncate font-serif text-lg font-bold text-slate-900 transition-colors group-hover:text-indigo-700 md:text-xl dark:text-white dark:group-hover:text-indigo-300">{card.name}</h2>
                  <span className="mt-1 flex items-center gap-1.5 text-xs font-bold tracking-widest text-indigo-700 dark:text-indigo-300">
                    <span aria-hidden="true" className="size-2 rounded-full bg-indigo-500" />
                    {roles[card.kind]}
                  </span>
                </div>
              </div>
              <p className="line-clamp-3 font-serif text-sm leading-relaxed break-words text-slate-700 dark:text-slate-300">{card.description}</p>
            </Link>
          </li>
        ))}
      </ul>
      {!cards.length && <p role="status" className="text-sm">没有找到匹配的名片。</p>}
    </section>
  );
}
