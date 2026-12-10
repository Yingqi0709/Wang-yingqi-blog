import Navbar from '@/components/Navbar';
import PageTransition from '@/components/PageTransition';
import { siteConfig } from '@/siteConfig';
import { listFriends } from '@/lib/friendStore';
import FriendsBoard from './FriendsBoard';

export const dynamic = 'force-dynamic';
export const metadata = { title: '友链 | ' + siteConfig.title, description: '交换博客名片，拜访博友。' };

export default async function FriendsPage() {
  const friends = await listFriends(true);
  return <><Navbar /><PageTransition><FriendsBoard friends={friends} /></PageTransition></>;
}
