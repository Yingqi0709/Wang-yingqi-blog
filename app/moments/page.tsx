import { headers } from 'next/headers';
import { isLocalAlbumHost } from '../../lib/albumAccess';
import { readMarkdownDirs } from '../../lib/content';
import Navbar from '../../components/Navbar';
import PageTransition from '../../components/PageTransition';
import MomentList, { type Moment } from './MomentList';
import { siteConfig } from '../../siteConfig';

export const metadata = {
  title: "说说 | " + siteConfig.title,
  description: "生活动态与瞬间记录",
};

export default async function MomentsPage() {
  const canPublish = isLocalAlbumHost((await headers()).get('host'));

  // 同时扫描两个可能的目录（老文件可能在 posts/moments/），按 id 去重。
  const allMoments: Moment[] = readMarkdownDirs(['posts/moments', 'moments']).map(({ slug, data, content }) => ({
    id: slug,
    date: data.date instanceof Date ? data.date.toISOString() : data.date || '1970-01-01',
    location: data.location || '',
    images: data.images || [],
    content: content.trim()
  }));

  return (
    <div className="min-h-screen relative pb-10 flex flex-col">
      <Navbar />
      <PageTransition>
        <MomentList
          canPublish={canPublish}
          moments={allMoments}
          authorName={siteConfig.authorName}
          avatarUrl={siteConfig.avatarUrl}
        />
      </PageTransition>
    </div>
  );
}
