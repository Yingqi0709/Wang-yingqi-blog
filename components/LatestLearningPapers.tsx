'use client';

import { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

type Paper = { id: string; title: string; date: string };

function readPapers(xml: string): Paper[] {
  const feed = new DOMParser().parseFromString(xml, 'application/xml');
  if (feed.documentElement.localName !== 'feed') throw new Error('Invalid arXiv feed');
  return Array.from(feed.getElementsByTagNameNS('http://www.w3.org/2005/Atom', 'entry')).flatMap(entry => {
    const field = (name: string) => entry.getElementsByTagNameNS('http://www.w3.org/2005/Atom', name)[0]?.textContent?.trim() ?? '';
    const id = field('id').match(/^https?:\/\/arxiv\.org\/abs\/(\d{4}\.\d{4,5}(?:v\d+)?)$/)?.[1];
    const title = field('title').replace(/\s+/g, ' ');
    const date = field('published').slice(0, 10);
    return id && title && date ? [{ id, title, date }] : [];
  });
}

export default function LatestLearningPapers() {
  const [papers, setPapers] = useState<Paper[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/briefing/papers', { signal: controller.signal });
        if (!response.ok) throw new Error('Feed unavailable');
        const entries = readPapers(await response.text());
        if (!controller.signal.aborted) setPapers(entries);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt]);

  return (
    <section aria-label="深度学习最新投稿" className="mt-4 border-t border-slate-300/60 pt-4 dark:border-white/10">
      <h4 className="text-xs tracking-wide text-slate-600 dark:text-slate-300">arXiv · 深度学习最新投稿</h4>
      {failed ? (
        <p role="status" className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          暂时无法连接 arXiv。
          <button type="button" className="ml-2 underline" onClick={() => { setFailed(false); setAttempt(value => value + 1); }}>重新查找</button>
        </p>
      ) : papers?.length ? (
        <ul className="mt-2 divide-y divide-slate-200/50 dark:divide-white/10">
          {papers.map(paper => <li key={paper.id}>
            <a href={`https://arxiv.org/abs/${paper.id}`} target="_blank" rel="noopener noreferrer" className="flex items-baseline gap-3 py-2.5 text-xs leading-relaxed text-slate-700 hover:text-indigo-600 dark:text-slate-200 dark:hover:text-indigo-300">
              <time dateTime={paper.date} className="shrink-0 font-mono text-[10px] text-slate-500 dark:text-slate-400">{paper.date}</time>
              <span lang="en" className="flex-1">{paper.title}</span><ArrowUpRight size={12} />
            </a>
          </li>)}
        </ul>
      ) : <p role="status" className="mt-3 text-xs text-slate-500 dark:text-slate-400">{papers ? '暂无匹配的投稿。' : '正在查找论文…'}</p>}
    </section>
  );
}
