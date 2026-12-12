import Link from 'next/link';
import Image from 'next/image';
import { siteConfig } from '@/siteConfig';
import { notFound } from 'next/navigation';
import { BookOpen, MessageSquare, Pencil } from 'lucide-react';
import { getBlog } from '@/lib/communityStore';
import glass from '@/components/LiquidGlassButton.module.css';
import { CommunityForm, ShareBlog, SubmitButton } from '../controls';
import { currentMember } from '../server';

const panel = 'rounded-3xl border border-white/60 bg-white/70 p-5 shadow-lg backdrop-blur-xl sm:p-8 dark:border-white/15 dark:bg-slate-800/80';
const input = 'mt-1.5 block w-full rounded-xl border border-slate-400/45 bg-white/80 px-3 py-2.5 text-base dark:bg-slate-950/65';
const muted = 'text-sm text-slate-600 dark:text-slate-300';
const dateFormat = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Shanghai' });

function DateStamp({ value }: { value: number }) {
  return <time dateTime={new Date(value).toISOString()} className={muted}>{dateFormat.format(value)}</time>;
}

type Props = { params: Promise<{ handle: string }>; searchParams: Promise<{ articles?: string; notes?: string }> };
function pageNumber(value?: string) {
  const page = Number(value);
  return Number.isSafeInteger(page) && page >= 1 && page <= 1000000 ? page : 1;
}

export default async function MemberBlog({ params, searchParams }: Props) {
  const [{ handle }, viewer, query] = await Promise.all([params, currentMember(), searchParams]);
  const articles = pageNumber(query.articles), guestbook = pageNumber(query.notes);
  const blog = await getBlog(handle, viewer?.handle, articles, guestbook);
  const isOwner = handle.toLowerCase() === siteConfig.communityOwnerHandle;
  if (!blog) {
    if (!isOwner) notFound();
    return <div className="mx-auto max-w-4xl space-y-5 text-slate-900 dark:text-white">
      <Link href="/friends" className="text-sm underline underline-offset-4">← 返回友链</Link>
      <header className={panel}>
        <Image src={siteConfig.avatarUrl} width={80} height={80} alt="" className="mb-4 size-20 rounded-full border-4 border-violet-400/65 object-cover" />
        <p className={muted}>站主 · @{siteConfig.communityOwnerHandle}</p>
        <h1 className="mt-2 text-3xl font-bold">{siteConfig.authorName}的博客</h1>
        <p className="my-4 leading-7">{siteConfig.bio}</p>
        <Link href="/about" className={glass.button}>关于站主</Link>
        <p className={'mt-6 ' + muted}>站主认领账号后可加好友、留言。 <Link className="underline underline-offset-4" href={'/friends?mode=register&handle=' + siteConfig.communityOwnerHandle + '#account'}>站主认领</Link></p>
      </header></div>;
  }
  const { member, relationship, posts, notes } = blog;
  const own = relationship === 'self';
  const url = '/community/' + member.handle;
  const login = (target: string) => '/friends?returnTo=' + encodeURIComponent(target) + '#account';
  function pages(what: 'articles' | 'notes', current: number, more: boolean) {
    const href = (page: number) => url + '?articles=' + (what === 'articles' ? page : articles) + '&notes=' + (what === 'notes' ? page : guestbook) + (what === 'articles' ? '#posts-title' : '#guestbook-title');
    if (current === 1 && !more) return null;
    return <nav className="mt-4 flex gap-4 text-sm underline" aria-label={what === 'articles' ? '文章翻页' : '留言翻页'}>
      {current > 1 && <Link href={href(current - 1)}>上一页</Link>}{more && <Link href={href(current + 1)}>下一页</Link>}
    </nav>;
  }

  function friendButton(action: string, label: string) {
    return <CommunityForm action={action} handle={member.handle}><SubmitButton>{label}</SubmitButton></CommunityForm>;
  }

  return <div className="mx-auto w-full max-w-4xl space-y-6 text-slate-900 dark:text-slate-50">
    <Link href="/friends" className="text-sm underline underline-offset-4">← 返回友链</Link>
    <header className={panel}>
      {isOwner && <Image src={siteConfig.avatarUrl} width={80} height={80} alt="" className="mb-4 size-20 rounded-full border-4 border-violet-400/65 object-cover" />}
      <p className={muted}>{isOwner && '站主 · '}@{member.handle}</p>
      <h1 className="mt-2 break-words text-3xl font-bold sm:text-4xl">{member.nickname}的博客</h1>
      {(member.bio || isOwner) && <p className="mt-4 whitespace-pre-wrap break-words leading-7">{member.bio || siteConfig.bio}</p>}
      <div className="mt-5 flex flex-wrap items-start gap-3">
        <ShareBlog handle={member.handle} />
        {!viewer && <Link href={login(url)} className={glass.button}>登录后加好友</Link>}
        {viewer && relationship === 'none' && friendButton('request', '加好友')}
        {relationship === 'outgoing' && friendButton('cancel', '撤回好友申请')}
        {relationship === 'incoming' && <>{friendButton('accept', '接受好友申请')}{friendButton('decline', '拒绝申请')}</>}
        {relationship === 'friends' && <><Link prefetch={false} href={'/community/messages/' + member.handle} className={glass.button}>发私信</Link>{friendButton('remove', '解除好友关系')}</>}
      </div>
      {own && <details className="mt-6 border-t border-slate-400/25 pt-4">
        <summary className="w-fit cursor-pointer font-semibold">编辑个人资料</summary>
        <CommunityForm action="profile" className="mt-4 space-y-4">
          <label className="block">昵称<input name="nickname" className={input} required maxLength={40} defaultValue={member.nickname} /></label>
          {!isOwner && <label className="block">名片头像链接（选填）<input name="avatar" type="url" className={input} maxLength={2048} defaultValue={member.avatar} placeholder="https://…" /></label>}
          <label className="block">个人简介<textarea name="bio" className={input} maxLength={300} rows={3} defaultValue={member.bio} /></label>
          <SubmitButton>保存资料</SubmitButton>
        </CommunityForm>
      </details>}
    </header>
    <section className={panel} aria-labelledby="posts-title">
      <h2 id="posts-title" className="flex items-center gap-2 text-2xl font-bold"><BookOpen size={23} aria-hidden="true" />博客文章</h2>
      {own && <details className="mt-5">
        <summary className="w-fit cursor-pointer font-semibold"><span className="inline-flex items-center gap-1.5"><Pencil size={16} aria-hidden="true" />写文章</span></summary>
        <CommunityForm action="post" resetOnSuccess className="mt-4 space-y-4">
          <label className="block">文章标题<input className={input} name="title" maxLength={100} required /></label>
          <label className="block">文章正文<textarea className={input} name="body" rows={6} maxLength={12000} required /></label>
          <SubmitButton>发表文章</SubmitButton>
        </CommunityForm>
      </details>}
      {posts.length === 0 && <p className={'mt-5 ' + muted}>还没有发表文章。</p>}
      {posts.map(post => <article key={post.id} className="mt-6 border-t border-slate-400/25 pt-5">
        <h3 className="break-words text-xl font-semibold">{post.title}</h3>
        <DateStamp value={post.createdAt} />
        <p className="my-4 whitespace-pre-wrap break-words leading-8">{post.body}</p>
        {own && <CommunityForm action="deletePost" idValue={post.id}><SubmitButton>删除文章</SubmitButton></CommunityForm>}
      </article>)}
      {pages('articles', articles, blog.hasMorePosts)}
    </section>
    <section id="guestbook" aria-labelledby="guestbook-title" className={panel + ' scroll-mt-24'}>
      <h2 id="guestbook-title" className="flex items-center gap-2 text-2xl font-bold"><MessageSquare size={23} aria-hidden="true" />留言板</h2>
      {viewer ? <CommunityForm action="note" handle={member.handle} resetOnSuccess className="my-5 space-y-3">
        <label className="block">公开留言<textarea name="body" className={input} rows={3} maxLength={1000} required /></label>
        <SubmitButton>发表留言</SubmitButton>
      </CommunityForm> : <Link href={login(url + '#guestbook')} className={glass.button + ' mt-4'}>登录后留言</Link>}
      {notes.length === 0 && <p className={'mt-5 ' + muted}>还没有留言。</p>}
      {notes.map(note => <article key={note.id} className="mt-5 border-t border-slate-400/25 pt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <Link href={'/community/' + note.author.handle} className="break-words font-semibold underline-offset-4 hover:underline">{note.author.nickname}</Link><DateStamp value={note.createdAt} />
        </div>
        <p className="my-3 whitespace-pre-wrap break-words leading-7">{note.body}</p>
        {(own || viewer?.handle === note.author.handle) && <CommunityForm action="deleteNote" idValue={note.id}><SubmitButton>删除留言</SubmitButton></CommunityForm>}
      </article>)}
      {pages('notes', guestbook, blog.hasMoreNotes)}
    </section>
  </div>;
}
