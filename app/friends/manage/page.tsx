import Navbar from '@/components/Navbar';
import Link from 'next/link';
import { siteConfig } from '@/siteConfig';
import FriendManager from './FriendManager';
import { currentMember } from '@/app/community/server';
import { redirect, notFound } from 'next/navigation';

export const metadata = { title: '友链管理 | ' + siteConfig.title, robots: { index: false } };

export default async function ManagePage() {
  const member = await currentMember();
  if (!member) redirect('/friends?returnTo=%2Ffriends%2Fmanage#account');
  if (member.handle !== siteConfig.communityOwnerHandle) notFound();
  return <><Navbar /><main className="relative z-10 mx-auto w-full max-w-3xl px-6 pt-28 pb-20">
    <Link href="/friends" className="text-sm underline underline-offset-4">返回友链</Link>
    <h1 className="mt-6 text-3xl">友链管理</h1>
    <p className="mt-2 mb-6 text-sm">站主 · <Link href="/about" className="underline underline-offset-4">{siteConfig.authorName}</Link></p>
    <FriendManager />
  </main></>;
}
