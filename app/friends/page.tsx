import Navbar from '@/components/Navbar';
import PageTransition from '@/components/PageTransition';
import { siteConfig } from '@/siteConfig';
import DirectoryWall from './DirectoryWall';

export const metadata = { title: '友链 | ' + siteConfig.title, description: '在云端引力名片墙发现独立博客，和站主交换友链。' };

export default function FriendsPage() {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const address = configuredUrl && URL.canParse(configuredUrl) ? new URL(configuredUrl) : null;
  const siteUrl = address && ['https:', 'http:'].includes(address.protocol) ? address.origin + '/' : siteConfig.publicUrl;

  return (
    <>
      <Navbar />
      <PageTransition>
        <main className="relative z-10 mx-auto w-full max-w-5xl px-5 pt-28 pb-20 text-slate-900 sm:px-10 md:pt-36 dark:text-white">
          <DirectoryWall siteUrl={siteUrl} />
        </main>
      </PageTransition>
    </>
  );
}
