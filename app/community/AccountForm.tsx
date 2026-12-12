'use client';

import Link from 'next/link';
import { useState } from 'react';
import { siteConfig } from '@/siteConfig';
import { CommunityForm, SubmitButton } from './controls';

const input = 'mt-1 block w-full rounded-xl border border-slate-400/40 bg-white/60 px-3 py-2.5 dark:bg-slate-950/45';

export default function AccountForm({ register, initialHandle, returnTo }: { register: boolean; initialHandle: string; returnTo: string }) {
  const [handle, setHandle] = useState(initialHandle);
  const search = new URLSearchParams({ mode: register ? 'login' : 'register' });
  if (handle) search.set('handle', handle);
  if (returnTo) search.set('returnTo', returnTo);
  return <section id="account" className="scroll-mt-24">
    <h2 className="text-2xl font-bold">{register ? '创建我的博客' : '登录博友账号'}</h2>
    <CommunityForm key={register ? 'register' : 'login'} action={register ? 'register' : 'login'} returnTo={returnTo} className="mt-5 grid gap-4">
      <label>账号<input className={input} name="handle" defaultValue={initialHandle} onChange={e => setHandle(e.target.value)} autoComplete="username" required maxLength={24}
        pattern={register ? '[a-zA-Z][a-zA-Z0-9_\\-]{2,23}' : undefined} aria-describedby={register ? 'handle-hint' : undefined} /></label>
      {register && <><p id="handle-hint" className="-mt-3 text-xs">以英文字母开头，共 3–24 位，可用数字、下划线和短横线。账号会出现在博客地址中。</p>
        <label>昵称<input className={input} name="nickname" autoComplete="nickname" required maxLength={40} /></label></>}
      <label>密码<input className={input} name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} required minLength={register ? 8 : undefined} maxLength={128} placeholder={register ? '至少 8 位' : undefined} /></label>
      {register && handle.trim().toLowerCase() === siteConfig.communityOwnerHandle &&
        <label>站主管理密钥<input className={input} type="password" name="ownerKey" autoComplete="off" required /></label>}
      <div className="flex flex-wrap items-center gap-4"><SubmitButton>{register ? '注册并创建博客' : '登录'}</SubmitButton>
        <Link href={'/friends?' + search.toString() + '#account'} className="text-sm underline underline-offset-4">{register ? '已有账号？去登录' : '注册并创建博客'}</Link></div>
    </CommunityForm>
  </section>;
}
