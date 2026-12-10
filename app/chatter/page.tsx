import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { headers } from 'next/headers';
import { isLocalAlbumHost } from '../../lib/albumAccess';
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
  // 注意：这里我们假设你的 md 文件放在根目录的 chatters 文件夹里
  const chattersDirectory = path.join(process.cwd(), 'chatters');
  let chatters: Chatter[] = [];

  try {
    // 确保文件夹存在
    if (!fs.existsSync(chattersDirectory)) {
      fs.mkdirSync(chattersDirectory);
    }

    const fileNames = fs.readdirSync(chattersDirectory).filter(fileName => fileName.endsWith('.md'));

    chatters = fileNames.map(fileName => {
      const slug = fileName.replace(/\.md$/, '');
      const fileContents = fs.readFileSync(path.join(chattersDirectory, fileName), 'utf8');
      const { data, content } = matter(fileContents);

      return {
        slug,
        title: data.title || '',
        date: data.date instanceof Date ? data.date.toISOString() : data.date || '未知时间',
        tags: data.tags || [],
        mood: data.mood || '',
        cover: data.cover || '',
        content: content.replace(/^#+ .*\n/m, '') // 去除开头的 markdown 标题以优化截取显示
      };
    }).sort((a, b) => (new Date(b.date).getTime() - new Date(a.date).getTime())); // 按时间倒序
  } catch (e) {
    console.error(`读取${siteConfig.chatterTitle}文件失败:`, e);
  }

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
