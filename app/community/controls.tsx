'use client';

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Copy } from 'lucide-react';
import glass from '@/components/LiquidGlassButton.module.css';
import { copyText } from '@/lib/copyText';
import { communityAction, type ActionResult } from './actions';

const Pending = createContext(false);
const initial: ActionResult = { ok: false, message: '' };
const subscribeToHydration = () => () => {};
const onClient = () => true;
const onServer = () => false;

type FormProps = {
  action: string; handle?: string; idValue?: number; returnTo?: string; resetOnSuccess?: boolean;
  className?: string; children: ReactNode;
};

export function CommunityForm({ action, handle, idValue, returnTo, resetOnSuccess, children, className }: FormProps) {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState(initial);
  const hydrated = useSyncExternalStore(subscribeToHydration, onClient, onServer);
  const router = useRouter();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    data.set('action', action);
    if (handle) data.set('handle', handle);
    if (idValue !== undefined) data.set('id', String(idValue));
    if (returnTo) data.set('returnTo', returnTo);
    setPending(true);
    setResult(initial);
    try {
      const next = await communityAction(initial, data);
      setResult(next);
      if (next.ok) {
        if (resetOnSuccess) form.reset();
        if (next.redirectTo) window.location.replace(next.redirectTo);
        else router.refresh();
      }
    } catch {
      setResult({ ok: false, message: '连接中断，请刷新确认是否已保存。' });
    } finally {
      setPending(false);
    }
  }
  return <form method="post" data-action={action} className={className} onSubmit={submit}>
    <fieldset disabled={!hydrated} className="contents min-w-0">
      <Pending.Provider value={pending}>{children}</Pending.Provider>
    </fieldset>
    {result.message && <p role={result.ok ? 'status' : 'alert'} className="mt-2 text-sm font-medium">{result.message}</p>}
  </form>;
}

export function SubmitButton({ children, className = '' }: { children: ReactNode; className?: string }) {
  const pending = useContext(Pending);
  return <button type="submit" disabled={pending} className={glass.button + ' ' + className}>{pending ? '正在提交…' : children}</button>;
}

export function ShareBlog({ handle }: { handle: string }) {
  const [message, setMessage] = useState('');
  async function copy() {
    const url = new URL('/community/' + encodeURIComponent(handle), window.location.origin).href;
    setMessage(await copyText(url) ? '主页链接已复制' : url);
  }
  return <span className="inline-flex flex-wrap items-center gap-2">
    <button className={glass.button} type="button" onClick={copy}><Copy size={15} aria-hidden="true" />复制主页链接</button>
    {message && <span className="select-all break-all text-xs" role="status">{message}</span>}
  </span>;
}

export function RefreshConversation() {
  const router = useRouter();
  useEffect(() => {
    function refresh() { if (document.visibilityState === 'visible') router.refresh(); }
    const interval = window.setInterval(refresh, 8000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [router]);
  return null;
}
