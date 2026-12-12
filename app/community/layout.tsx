import Navbar from '@/components/Navbar';
import { siteConfig } from '@/siteConfig';

export const dynamic = 'force-dynamic';
export const metadata = { title: '博友社区 | ' + siteConfig.title };

export default function CommunityLayout({ children }: { children: React.ReactNode }) {
  return <><Navbar /><main className="relative mx-auto w-full max-w-6xl px-5 pt-24 pb-24 sm:px-10">{children}</main></>;
}
