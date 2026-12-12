import Navbar from '@/components/Navbar';
import PageTransition from '@/components/PageTransition';
import { siteConfig } from '@/siteConfig';
import { listFriends } from '@/lib/friendStore';
import { listDirectoryMembers } from '@/lib/communityStore';
import FriendsBoard from './FriendsBoard';
import DirectoryWall from './DirectoryWall';

export const dynamic = 'force-dynamic';
export const metadata = { title: '友链 | ' + siteConfig.title, description: '从云端引力名片墙认识站主和博友，逛逛大家的博客。' };

export default async function FriendsPage() {
  const [friends, members] = await Promise.all([listFriends(true), listDirectoryMembers()]);
  const ownerHandle = siteConfig.communityOwnerHandle;
  const owner = members.find(member => member.handle === ownerHandle);
  const cards = [
    { id: 'owner', kind: 'owner' as const, name: owner?.nickname || siteConfig.authorName, description: owner?.bio || siteConfig.bio,
      href: '/community/' + ownerHandle, avatar: siteConfig.avatarUrl },
    ...members.filter(member => member.handle !== ownerHandle).map(member => ({
      id: 'member-' + member.handle, kind: 'member' as const, name: member.nickname, description: member.bio || '@' + member.handle,
      href: '/community/' + member.handle, avatar: member.avatar,
    })),
    ...friends.map(friend => ({ id: 'link-' + friend.id, kind: 'external' as const, name: friend.name,
      description: friend.description, href: friend.url, avatar: friend.avatar })),
  ];
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || '';
  const address = URL.canParse(configuredUrl) ? new URL(configuredUrl) : null;
  const siteUrl = address && ['https:', 'http:'].includes(address.protocol)
    ? address.origin + '/' : siteConfig.publicUrl;
  return <><Navbar /><PageTransition>
    <main className="relative z-10 mx-auto w-full max-w-5xl px-5 pt-28 pb-20 text-slate-900 sm:px-10 md:pt-36 dark:text-white">
      <DirectoryWall cards={cards} />
      <FriendsBoard siteUrl={siteUrl} />
    </main>
  </PageTransition></>;
}
