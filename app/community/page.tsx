import Link from 'next/link';
import { BookOpen, Mail, UsersRound } from 'lucide-react';
import glass from '@/components/LiquidGlassButton.module.css';
import { getDashboard, searchMembers, type Member } from '@/lib/communityStore';
import { siteConfig } from '@/siteConfig';
import { currentMember } from './server';
import { CommunityForm, SubmitButton } from './controls';
import AccountForm from './AccountForm';

const panel = 'rounded-3xl border border-white/55 bg-white/55 p-6 shadow-lg backdrop-blur-xl sm:p-8 dark:border-white/15 dark:bg-slate-800/65';
const link = 'font-semibold text-indigo-800 underline-offset-4 hover:underline dark:text-indigo-200';
function MemberLink({ member }: { member: Member }) {
  return <Link className={link} href={'/community/' + member.handle}>{member.nickname} <span className="text-xs font-normal">@{member.handle}</span></Link>;
}
type Query = Promise<{ q?: string; mode?: string; handle?: string; returnTo?: string }>;

export default async function CommunityHome({ searchParams }: { searchParams: Query }) {
  const [query, me] = await Promise.all([searchParams, currentMember()]);
  const q = typeof query.q === 'string' ? query.q.slice(0, 80) : '';
  const [members, dashboard] = await Promise.all([searchMembers(q), me ? getDashboard(me.handle) : null]);
  return <div className="mx-auto max-w-5xl space-y-6 text-slate-900 dark:text-slate-50">
    <header className={panel}><h1 className="text-3xl font-black tracking-tight sm:text-4xl">博友社区</h1>
      <p className="mt-3">写自己的博客，去朋友的主页串门。</p>
      {me && <div className="mt-5 flex flex-wrap items-center gap-3">
        <Link className={glass.button} href={'/community/' + me.handle}><BookOpen size={17} />我的博客</Link>
        <Link className={glass.button} href="#inbox"><Mail size={17} />收件箱{dashboard?.threads.some(t => t.unread) && ' · 有新私信'}</Link>
        <CommunityForm action="logout"><SubmitButton>退出登录</SubmitButton></CommunityForm></div>}
    </header>
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <section className={panel}><h2 className="flex items-center gap-2 text-2xl font-bold"><UsersRound size={23} />发现博友</h2>
        <form action="/community" className="mt-4 flex gap-2"><input aria-label="搜索博客账号或昵称" name="q" maxLength={80} defaultValue={q}
          placeholder="输入账号或昵称" className="min-w-0 flex-1 rounded-xl border border-slate-400/40 bg-white/60 px-3 py-2 dark:bg-slate-950/45" />
          <button className={glass.button}>搜索</button></form>
        <ul className="mt-5 divide-y divide-slate-400/25">{members.map(m => <li key={m.handle} className="py-3">
          <MemberLink member={m} />{m.handle === siteConfig.communityOwnerHandle && <span className="ml-2 text-xs">站主</span>}
          {m.bio && <p className="mt-1 line-clamp-2 break-words text-sm">{m.bio}</p>}</li>)}</ul>
        {!members.length && <p className="text-sm">{q ? '没有找到匹配的博友。' : '还没有博友。注册后，你的博客会出现在这里。'}</p>}
      </section>
      {!me && <div className={panel}><AccountForm key={query.mode} register={query.mode === 'register'} initialHandle={typeof query.handle === 'string' ? query.handle : ''} returnTo={typeof query.returnTo === 'string' ? query.returnTo : ''} /></div>}
      {dashboard && <section className={panel}><h2 className="text-2xl font-bold">好友申请</h2>
        {!dashboard.incoming.length && !dashboard.outgoing.length && <p className="mt-4 text-sm">还没有待处理的申请。</p>}
        {dashboard.incoming.map(m => <div key={m.handle} className="mt-4 space-y-2"><p><MemberLink member={m} /> 想加你为好友</p>
          <div className="flex flex-wrap gap-2"><CommunityForm action="accept" handle={m.handle}><SubmitButton>接受</SubmitButton></CommunityForm>
          <CommunityForm action="decline" handle={m.handle}><SubmitButton>拒绝</SubmitButton></CommunityForm></div></div>)}
        {dashboard.outgoing.map(m => <div key={m.handle} className="mt-4 flex flex-wrap items-center gap-3"><p><MemberLink member={m} /> · 等待对方同意</p>
          <CommunityForm action="cancel" handle={m.handle}><SubmitButton>撤回申请</SubmitButton></CommunityForm></div>)}
      </section>}
    </div>
    {dashboard && <div className="grid items-start gap-6 lg:grid-cols-2"><section className={panel}><h2 className="text-2xl font-bold">我的好友</h2>
      {!dashboard.friends.length && <p className="mt-4 text-sm">打开博友的主页，点「加好友」发出第一份申请。</p>}
      {dashboard.friends.map(m => <div key={m.handle} className="mt-4 flex justify-between gap-3"><MemberLink member={m} />
        <Link prefetch={false} className={link} href={'/community/messages/' + m.handle}>发私信</Link></div>)}</section>
      <section id="inbox" className={panel + ' scroll-mt-24'}><h2 className="text-2xl font-bold">收件箱</h2>
        {!dashboard.threads.length && <p className="mt-4 text-sm">还没有私信。</p>}
        {dashboard.threads.map(t => <Link prefetch={false} className="mt-4 block border-t border-slate-400/25 pt-3" key={t.member.handle} href={'/community/messages/' + t.member.handle}>
          <span className={link}>{t.member.nickname}</span>{t.unread > 0 && <strong className="ml-2 text-sm">{t.unread} 条未读</strong>}
          <p className="truncate text-sm">{t.body}</p></Link>)}</section></div>}
  </div>;
}
