// src/app/about/page.tsx
import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { renderMarkdownPage } from '../../lib/markdownPage';
import { readMarkdownDir } from '../../lib/content';

import Navbar from '../../components/Navbar';
import PageTransition from '../../components/PageTransition';
import AboutClient from '../../components/AboutClient';
import { Suspense } from 'react';

function getDirActivities(dirName: string, typeLabel: '文章' | 'chatter' | '说说', linkPrefix: string) {
  return readMarkdownDir(dirName).map((file) => ({
    id: `${dirName}-${file.slug}.md`,
    type: typeLabel,
    title: file.data.title || file.slug,
    date: file.data.date ? new Date(file.data.date).toISOString() : '1970-01-01T00:00:00Z',
    url: `/${linkPrefix}/${file.slug}`
  }));
}

export default async function AboutPage() {
  const fullPath = path.join(process.cwd(), 'app', 'about', 'about.md');
  let contentHtml = "博主很懒，还没有写自我介绍哦...";
  let coverImage = "/media/about-cover.webp";
  let coverVideo: string | undefined;

  try {
    const { data, content } = matter(fs.readFileSync(fullPath, 'utf8'));
    if (data.cover) coverImage = data.cover;
    if (typeof data.coverVideo === 'string') coverVideo = data.coverVideo;

    // 没写语言的代码块按 C++ 高亮（原来用整行替换，会把结束围栏也改成 ```cpp）。
    const { html } = await renderMarkdownPage(content, { defaultLanguage: 'cpp' });
    contentHtml = html;
  } catch (e) {
    console.error("读取 about.md 失败", e);
  }

  const posts = getDirActivities('posts', '文章', 'posts');
  const chatters = getDirActivities('chatters', 'chatter', 'chatter');
  const moments = getDirActivities('moments', '说说', 'moments');

  const allActivities = [...posts, ...chatters, ...moments].sort((a, b) => {
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });

  return (
    <div className="min-h-screen relative pb-20">
      <Navbar />
      <PageTransition>
        <main className="w-[95%] md:w-[90%] max-w-4xl mx-auto mt-24 md:mt-28 relative z-10">

          <Suspense fallback={<div className="h-96 flex items-center justify-center text-slate-500 font-bold animate-pulse">正在载入档案...</div>}>
            {/* 🌟 组件原封不动，安全可靠 */}
            <AboutClient
              contentHtml={contentHtml}
              coverImage={coverImage}
              coverVideo={coverVideo}
              activities={allActivities}
            />
          </Suspense>
        </main>
      </PageTransition>
    </div>
  );
}
