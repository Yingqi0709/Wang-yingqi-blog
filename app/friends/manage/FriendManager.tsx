'use client';

import { useState } from 'react';
import type { FriendRecord } from '@/lib/friendLinks';
import glass from '@/components/LiquidGlassButton.module.css';
import FriendFields from '../FriendFields';
import { reviewLinks } from '../actions';

const panel = 'rounded-3xl border border-white/45 bg-white/60 p-6 shadow-lg backdrop-blur-xl dark:border-white/15 dark:bg-slate-800/60';

export default function FriendManager() {
  const [key, setKey] = useState('');
  const [records, setRecords] = useState<FriendRecord[] | null>(null);
  const [editing, setEditing] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function review(form?: FormData) {
    setBusy(true);
    setMessage('');
    try {
      const result = await reviewLinks(key, form);
      if (result.ok) {
        setRecords(result.records);
        setEditing('');
        if (form) setMessage('更改已保存。');
      } else setMessage(result.message);
    } catch { setMessage('连接失败，请重试。'); }
    finally { setBusy(false); }
  }
  return <>
    {records === null
      ? <form className={panel} onSubmit={event => { event.preventDefault(); void review(); }}>
          <label className="grid gap-2 text-sm font-bold">管理密钥
            <input required type="password" autoComplete="current-password" value={key} onChange={event => setKey(event.target.value)} className="rounded-xl border border-white/40 bg-white/55 px-4 py-2.5 dark:bg-slate-950/40" />
          </label>
          <button disabled={busy} className={`${glass.button} mt-4`}>进入管理</button>
        </form>
      : <>
        <div className="mb-5 flex justify-end gap-4 text-sm">
          <button disabled={busy} onClick={() => void review()}>刷新列表</button>
          <button disabled={busy} onClick={() => { setKey(''); setRecords(null); setEditing(''); setMessage(''); }}>退出管理</button>
        </div>
        {(['pending','published'] as const).map(status => {
          const group = records.filter(friend => friend.status === status);
          return <section key={status} className={`${panel} mb-5`}>
            <h2 className="mb-4 text-lg">{status === 'pending' ? '待审核' : '已展示'} · {group.length}</h2>
            {!group.length && <p className="text-sm">{status === 'pending' ? '暂时没有待审核的申请。' : '暂时没有公开展示的友链。'}</p>}
            {group.map(friend => <article key={friend.id} className="border-t border-slate-400/25 py-4">
              <h3><a href={friend.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{friend.name}</a></h3>
              <p className="mt-1 break-all text-xs">{friend.url}</p>
              <p className="my-2 break-words text-sm">{friend.description}</p>
              {editing === friend.id
                ? <form onSubmit={event => {
                    event.preventDefault();
                    const form = new FormData(event.currentTarget);
                    form.set('action','edit'); form.set('id',friend.id); void review(form);
                  }}><FriendFields friend={friend} />
                  <div className="mt-3 flex gap-4 text-sm"><button disabled={busy}>保存修改</button><button type="button" onClick={() => setEditing('')}>取消</button></div>
                </form>
                : <form className="flex gap-4 text-sm text-indigo-700 dark:text-indigo-300" onSubmit={event => {
                    event.preventDefault();
                    const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement;
                    if (button.value === 'remove' && !window.confirm('确认移除「' + friend.name + '」？')) return;
                    const form = new FormData(); form.set('id',friend.id); form.set('action',button.value); void review(form);
                  }}>
                  {status === 'pending' && <button disabled={busy} value="approve">通过申请</button>}
                  <button type="button" disabled={busy} onClick={() => setEditing(friend.id)}>编辑</button>
                  <button disabled={busy} value="remove">{status === 'pending' ? '拒绝申请' : '移除友链'}</button>
                </form>}
            </article>)}
          </section>;
        })}
      </>}
    <p role="status" className="mt-4 text-sm">{message}</p>
  </>;
}
