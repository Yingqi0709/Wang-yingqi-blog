import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getConversation } from '@/lib/communityStore';
import { legacyOwnerHandle } from '@/lib/communityOwner';
import { siteConfig } from '@/siteConfig';
import { CommunityForm, RefreshConversation, SubmitButton } from '../../controls';
import { currentMember } from '../../server';

export const metadata = { title: '好友私信', robots: { index: false } };
const clock = new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Shanghai' });

export default async function ConversationPage({ params, searchParams }: { params: Promise<{ handle: string }>; searchParams: Promise<{ before?: string }> }) {
  const [{ handle }, viewer, query] = await Promise.all([params, currentMember(), searchParams]);
  const oldOwnerLink = handle.toLowerCase() === legacyOwnerHandle;
  const threadPath = '/community/messages/' + (oldOwnerLink ? siteConfig.communityOwnerHandle : handle.toLowerCase());
  if (!viewer) redirect('/friends?returnTo=' + encodeURIComponent(threadPath) + '#account');
  const cursor = Number(query.before);
  const before = Number.isSafeInteger(cursor) && cursor > 0 ? cursor : undefined;
  if (oldOwnerLink) redirect(threadPath + (before ? '?before=' + before : ''));
  const conversation = await getConversation(viewer.handle, handle, before);
  if (!conversation) notFound();
  const { member, messages } = conversation;

  return <div className="mx-auto w-full max-w-3xl space-y-5 text-slate-900 dark:text-white">
    {!before && <RefreshConversation />}
    <Link href="/friends#inbox" className="text-sm underline underline-offset-4">← 返回收件箱</Link>
    <section className="rounded-3xl border border-white/55 bg-white/75 p-5 shadow-lg backdrop-blur-xl sm:p-8 dark:border-white/15 dark:bg-slate-800/85">
      <header className="border-b border-slate-400/30 pb-4">
        <h1 className="break-words text-2xl font-bold sm:text-3xl">和{member.nickname}的私信</h1>
        <Link href={'/community/' + member.handle} className="mt-2 inline-block text-sm underline underline-offset-4">访问 @{member.handle} 的博客</Link>
      </header>
      <nav aria-label="私信记录" className="mt-3 flex gap-4 text-sm underline">
        {conversation.hasOlder && <Link prefetch={false} href={'?before=' + messages[0].id}>查看更早的私信</Link>}
        {before && <Link prefetch={false} href={'/community/messages/' + member.handle}>返回最新私信</Link>}
      </nav>
      {messages.length ? <ol aria-label="聊天记录" className="my-5 flex flex-col gap-4">
        {messages.map(message => {
          const mine = message.sender === viewer.handle;
          return <li key={message.id} className={'max-w-[88%] ' + (mine ? 'self-end' : 'self-start')}>
            <p className={'mb-1 text-xs text-slate-600 dark:text-slate-300 ' + (mine ? 'text-right' : '')}>
              {mine ? '我' : member.nickname} · <time dateTime={new Date(message.createdAt).toISOString()}>{clock.format(message.createdAt)}</time>
            </p>
            <p className={'rounded-2xl px-4 py-2.5 whitespace-pre-wrap break-words leading-7 ' + (mine ? 'bg-indigo-100 dark:bg-indigo-900/70' : 'bg-slate-100 dark:bg-slate-700')}>{message.body}</p>
          </li>;
        })}
      </ol> : <p className="py-8 text-sm text-slate-600 dark:text-slate-300">还没有私信，给好友打个招呼吧。</p>}
      {!before && <CommunityForm action="message" handle={member.handle} resetOnSuccess className="space-y-3 border-t border-slate-400/30 pt-4">
        <label className="block font-semibold">写私信<textarea name="body" required maxLength={2000} rows={3} className="mt-2 block w-full rounded-xl border border-slate-400/45 bg-white/80 px-3 py-2.5 text-base font-normal dark:bg-slate-950/65" /></label>
        <SubmitButton>发送私信</SubmitButton>
      </CommunityForm>}
    </section>
  </div>;
}
