import Navbar from '@/components/Navbar';
import PageTransition from '@/components/PageTransition';
import { siteConfig } from '@/siteConfig';
import { listFriends } from '@/lib/friendStore';
import { getDashboard, listDirectoryMembers } from '@/lib/communityStore';
import Link from 'next/link';
import glass from '@/components/LiquidGlassButton.module.css';
import { currentMember } from '@/app/community/server';
import { CommunityForm, SubmitButton } from '@/app/community/controls';
import AccountForm from '@/app/community/AccountForm';
import FriendDashboard from './FriendDashboard';
import FriendsBoard from './FriendsBoard';
import DirectoryWall from './DirectoryWall';

export const dynamic = 'force-dynamic';
export const metadata = { title: '友链 | ' + siteConfig.title, description: '从云端引力名片墙认识站主和博友，逛逛大家的博客。' };

type Query = { q?: string; mode?: string; returnTo?: string; handle?: string };

export default async function FriendsPage({ searchParams }: { searchParams: Promise<Query> }) {
  const [friends, members, me, query] = await Promise.all([listFriends(true), listDirectoryMembers(), currentMember(), searchParams]);
  const dashboard = me ? await getDashboard(me.handle) : null;
  const q = typeof query.q === 'string' ? query.q.trim().slice(0, 80) : '';
  const search = q.toLowerCase();
  const returnTo = typeof query.returnTo === 'string' ? query.returnTo : '';
  const accountLink = (mode: string) => '/friends?mode=' + mode + (returnTo ? '&returnTo=' + encodeURIComponent(returnTo) : '') + '#account';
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
  ].filter(card => !search || card.name.toLowerCase().includes(search) ||
    (card.kind !== 'external' && card.href.slice('/community/'.length).includes(search)));
  const unread = dashboard?.threads.reduce((count, thread) => count + thread.unread, 0) ?? 0;
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || '';
  const address = URL.canParse(configuredUrl) ? new URL(configuredUrl) : null;
  const siteUrl = address && ['https:', 'http:'].includes(address.protocol)
    ? address.origin + '/' : siteConfig.publicUrl;
  return <><Navbar /><PageTransition>
    <main className="relative z-10 mx-auto w-full max-w-5xl px-5 pt-28 pb-20 text-slate-900 sm:px-10 md:pt-36 dark:text-white">
      <DirectoryWall cards={cards}>
        <div id="community" className="mt-6 flex scroll-mt-28 flex-wrap items-center gap-2" aria-label="博友">
          <form action="/friends" className="mr-auto flex items-center gap-2">
            <input type="search" name="q" defaultValue={q} maxLength={80} aria-label="搜索账号或昵称" placeholder="搜索账号或昵称" className="w-40 rounded-full border border-white/55 bg-white/50 px-4 py-2 text-sm backdrop-blur-md dark:border-white/15 dark:bg-slate-800/60" />
            <button className="text-sm font-bold underline-offset-4 hover:underline">搜索</button>
            {q && <Link href="/friends" className="text-sm underline">清除</Link>}
          </form>
          {me && dashboard ? <>
            <Link href={'/community/' + me.handle} className={glass.button}>我的博客</Link>
            <Link href="#requests" className={glass.button}>好友申请{dashboard.incoming.length > 0 && ' · ' + dashboard.incoming.length}</Link>
            <Link href="#my-friends" className={glass.button}>我的好友</Link>
            <Link href="#inbox" className={glass.button}>收件箱{unread > 0 && ' · ' + unread}</Link>
            <CommunityForm action="logout"><SubmitButton>退出登录</SubmitButton></CommunityForm>
          </> : <>
            <Link href={accountLink('login')} className={glass.button}>登录</Link>
            <Link href={accountLink('register')} className={glass.button}>注册并创建博客</Link>
          </>}
        </div>
      </DirectoryWall>
      {dashboard ? <FriendDashboard dashboard={dashboard} /> :
        <div className="mx-auto mt-10 max-w-xl rounded-3xl border border-white/55 bg-white/55 p-6 shadow-lg backdrop-blur-xl dark:border-white/15 dark:bg-slate-800/60">
          <AccountForm key={String(query.mode) + '/' + String(query.handle)} register={query.mode === 'register'}
            initialHandle={typeof query.handle === 'string' ? query.handle : ''} returnTo={returnTo} />
        </div>}
      <FriendsBoard siteUrl={siteUrl} />
    </main>
  </PageTransition></>;
}
