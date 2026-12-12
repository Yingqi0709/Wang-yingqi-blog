import { headers } from 'next/headers';
import { isLocalAlbumHost } from '../../lib/albumAccess';
import { readMarkdownDir } from '../../lib/content';
import Navbar from '../../components/Navbar';
import PageTransition from '../../components/PageTransition';
import ChatterBoard, { type Chatter } from './ChatterBoard';
import { siteConfig } from '@/siteConfig';


export const metadata = {
  title: `${siteConfig.chatterTitle} | ${siteConfig.title}`,
  description: siteConfig.chatterDescription,
};

export default async function ChatterPage() {
  const canPublish = isLocalAlbumHost((await headers()).get('host'));
  const chatters: Chatter[] = readMarkdownDir('chatters')
    .map(({ slug, data, content }) => ({
      slug,
      title: data.title || '',
      date: data.date instanceof Date ? data.date.toISOString() : data.date || '未知时间',
      tags: data.tags || [],
      mood: data.mood || '',
      cover: data.cover || '',
      // 去掉正文开头的一级标题，列表卡只展示正文
      content: content.replace(/^#+ .*\n/m, '')
    }))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="min-h-screen relative pb-10">
      <Navbar />
      <PageTransition>
        {/* 将解析好的数据传递给客户端组件进行瀑布流渲染 */}
        <ChatterBoard chatters={chatters} canPublish={canPublish} />
      </PageTransition>
    </div>
  );
}
