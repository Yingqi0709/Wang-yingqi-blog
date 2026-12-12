import Navbar from '@/components/Navbar';
import PageTransition from '@/components/PageTransition';
import { siteConfig } from '@/siteConfig';
import { listFriends } from '@/lib/friendStore';
import FriendsBoard from './FriendsBoard';

export const dynamic = 'force-dynamic';
export const metadata = { title: '友链 | ' + siteConfig.title, description: '联系站主、分享博客或申请交换友链。' };

export default async function FriendsPage() {
  const friends = await listFriends(true);
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || '';
  const address = URL.canParse(configuredUrl) ? new URL(configuredUrl) : null;
  const siteUrl = address && ['https:', 'http:'].includes(address.protocol)
    ? address.origin + '/' : siteConfig.publicUrl;
  return <><Navbar /><PageTransition><FriendsBoard friends={friends} siteUrl={siteUrl} /></PageTransition></>;
}
