import Link from 'next/link';
import type { getDashboard, Member } from '@/lib/communityStore';
import { CommunityForm, SubmitButton } from '@/app/community/controls';

const panel = 'rounded-3xl border border-white/55 bg-white/55 p-6 shadow-lg backdrop-blur-xl sm:p-8 dark:border-white/15 dark:bg-slate-800/65';
const link = 'font-semibold text-indigo-800 underline-offset-4 hover:underline dark:text-indigo-200';
function MemberLink({ member }: { member: Member }) {
  return <Link className={link} href={'/community/' + member.handle}>{member.nickname} <span className="text-xs font-normal">@{member.handle}</span></Link>;
}
export default function FriendDashboard({ dashboard }: { dashboard: Awaited<ReturnType<typeof getDashboard>> }) {
  return <div className="mt-10 grid items-start gap-5 lg:grid-cols-2">
      <section id="requests" className={panel + " scroll-mt-24"}><h2 className="text-2xl font-bold">好友申请</h2>
        {!dashboard.incoming.length && !dashboard.outgoing.length && <p className="mt-4 text-sm">还没有待处理的申请。</p>}
        {dashboard.incoming.map(m => <div key={m.handle} className="mt-4 space-y-2"><p><MemberLink member={m} /> 想加你为好友</p>
          <div className="flex flex-wrap gap-2"><CommunityForm action="accept" handle={m.handle}><SubmitButton>接受</SubmitButton></CommunityForm>
          <CommunityForm action="decline" handle={m.handle}><SubmitButton>拒绝</SubmitButton></CommunityForm></div></div>)}
        {dashboard.outgoing.map(m => <div key={m.handle} className="mt-4 flex flex-wrap items-center gap-3"><p><MemberLink member={m} /> · 等待对方同意</p>
          <CommunityForm action="cancel" handle={m.handle}><SubmitButton>撤回申请</SubmitButton></CommunityForm></div>)}
      </section>
      <section id="my-friends" className={panel + " scroll-mt-24"}><h2 className="text-2xl font-bold">我的好友</h2>
      {!dashboard.friends.length && <p className="mt-4 text-sm">打开博友的主页，点「加好友」发出第一份申请。</p>}
      {dashboard.friends.map(m => <div key={m.handle} className="mt-4 flex justify-between gap-3"><MemberLink member={m} />
        <Link prefetch={false} className={link} href={'/community/messages/' + m.handle}>发私信</Link></div>)}</section>
      <section id="inbox" className={panel + ' scroll-mt-24'}><h2 className="text-2xl font-bold">收件箱</h2>
        {!dashboard.threads.length && <p className="mt-4 text-sm">还没有私信。</p>}
        {dashboard.threads.map(t => <Link prefetch={false} className="mt-4 block border-t border-slate-400/25 pt-3" key={t.member.handle} href={'/community/messages/' + t.member.handle}>
          <span className={link}>{t.member.nickname}</span>{t.unread > 0 && <strong className="ml-2 text-sm">{t.unread} 条未读</strong>}
          <p className="truncate text-sm">{t.body}</p></Link>)}</section>
  </div>;
}
