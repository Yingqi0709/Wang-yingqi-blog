'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CommunityForm, SubmitButton } from './controls';

const input = 'mt-2 block w-full rounded-xl border border-slate-400/40 bg-white/60 px-4 py-3 text-base font-normal outline-offset-2 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:bg-slate-950/45';

export default function AccountForm({ register, initialHandle, returnTo }: { register: boolean; initialHandle: string; returnTo: string }) {
  const [handle, setHandle] = useState(initialHandle);
  const search = new URLSearchParams({ mode: register ? 'login' : 'register' });
  if (handle) search.set('handle', handle);
  if (returnTo) search.set('returnTo', returnTo);
  return <section id="account" aria-labelledby="account-title" className="scroll-mt-28 rounded-3xl border border-white/60 bg-white/60 p-7 shadow-xl backdrop-blur-xl sm:p-10 dark:border-white/15 dark:bg-slate-800/65">
    <h1 id="account-title" className="font-serif text-3xl font-bold tracking-wide">{register ? '注册博友账号' : '登录博友账号'}</h1>
    <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">{register ? '注册后就能拥有自己的博客，和博友互加好友。' : '登录后即可浏览友链、添加好友和收发私信。'}</p>
    <CommunityForm key={register ? 'register' : 'login'} action={register ? 'register' : 'login'} returnTo={returnTo} className="mt-7 grid gap-5">
      <label>账号<input className={input} name="handle" defaultValue={initialHandle} onChange={e => setHandle(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} required maxLength={24}
        pattern={register ? '[a-zA-Z][a-zA-Z0-9_\\-]{2,23}' : undefined} aria-describedby={register ? 'handle-hint' : undefined} /></label>
      {register && <><p id="handle-hint" className="-mt-3 text-xs">以英文字母开头，共 3–24 位，可用数字、下划线和短横线。账号会出现在博客地址中。</p>
        <label>昵称<input className={input} name="nickname" autoComplete="nickname" required maxLength={40} /></label></>}
      <label>密码<input className={input} name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} required minLength={register ? 8 : undefined} maxLength={128} placeholder={register ? '至少 8 位' : undefined} /></label>
      <SubmitButton className="mt-1 w-full">{register ? '注册并进入友链' : '登录'}</SubmitButton>
    </CommunityForm>
    <p className="mt-6 text-center text-sm text-slate-700 dark:text-slate-300">
      {register ? '已有账号？' : '还没有账号？'} <Link href={'/friends?' + search.toString() + '#account'} className="font-semibold text-indigo-800 underline underline-offset-4 dark:text-indigo-200">{register ? '去登录' : '注册账号'}</Link>
    </p>
  </section>;
}
