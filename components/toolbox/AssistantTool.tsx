'use client';

import Link from 'next/link';
import { ArrowUp, Feather, RotateCcw, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import styles from './AssistantTool.module.css';

type Message = { role: 'user' | 'assistant'; content: string };
const historyKey = 'toolbox-chat-v1';
const suggestions = ['最近有哪些文章？', '介绍一下博主', '照片墙在哪里？'];

function loadHistory(): Message[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(historyKey) || '[]');
    if (Array.isArray(saved) && saved.length <= 30 && saved.every((m, i) =>
      m?.role === (i % 2 ? 'assistant' : 'user') && typeof m.content === 'string' && m.content.length <= 4000)) return saved;
  } catch { /* Session storage may be unavailable. */ }
  return [];
}

function replyText(text: string) {
  // Only make links to site paths clickable; render all other text literally.
  const part = /(\[[^\]\n]+\]\(\/(?!\/)[\w/%.-]*\))/g;
  return text.split(part).map((s, i) => {
    const link = /^\[([^\]\n]+)\]\((\/(?!\/)[\w/%.-]*)\)$/.exec(s);
    return link ? <Link key={i} href={link[2]}>{link[1]}</Link> : s;
  });
}

export default function AssistantTool() {
  const [history, setHistory] = useState<Message[]>(loadHistory);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef<AbortController | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const unanswered = history.at(-1)?.role === 'user';

  useEffect(() => {
    try { sessionStorage.setItem(historyKey, JSON.stringify(history)); } catch { /* Optional. */ }
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [history, loading, error]);
  useEffect(() => () => { pending.current?.abort(); pending.current = null; }, []);

  async function send(text: string, retry = false) {
    const content = text.trim();
    if (!content || pending.current) return;
    const previous = unanswered ? history.slice(0, -1) : history;
    const next: Message[] = [...previous.slice(-28), { role: 'user', content }];
    const controller = new AbortController();
    pending.current = controller;
    setHistory(next);
    if (!retry) setDraft('');
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/assistant', { method: 'POST', signal: controller.signal,
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: next.slice(-11) }) });
      const data = await response.json();
      if (!response.ok || typeof data.reply !== 'string') throw new Error(data.error || '暂时无法回复，请重试。');
      if (pending.current === controller) setHistory([...next, { role: 'assistant', content: data.reply }]);
    } catch (cause) {
      if (!controller.signal.aborted && pending.current === controller)
        setError(cause instanceof Error && !(cause instanceof TypeError) && !(cause instanceof SyntaxError)
          ? cause.message : '连接中断，请检查网络后重试。');
    } finally {
      if (pending.current === controller) { pending.current = null; setLoading(false); }
    }
  }

  function stop() {
    pending.current?.abort();
    pending.current = null;
    setLoading(false);
  }

  return <div className={styles.chat}>
    <header className={styles.head}>
      <div className={styles.mark}><Feather size={21} aria-hidden="true" /></div>
      <h2>博客助手</h2>
      {history.length > 0 && <button className={styles.clear} type="button" aria-label="清空对话" title="清空对话"
        onClick={() => { stop(); setHistory([]); setDraft(''); setError(''); input.current?.focus(); }}><RotateCcw size={16} /></button>}
    </header>
    <div ref={log} role="log" aria-label="聊天记录" aria-live="polite" className={styles.log}>
      {!history.length && <div className={styles.welcome}>
        <p>今天想聊点什么？</p>
        <div className={styles.prompts}>{suggestions.map(s => <button type="button" key={s} onClick={() => send(s)}>{s}</button>)}</div>
      </div>}
      {history.map((m, i) => <div key={i} className={styles.message} data-role={m.role}>
        <span className="sr-only">{m.role === 'user' ? '你' : '助手'}：</span>{m.role === 'assistant' ? replyText(m.content) : m.content}
      </div>)}
      {loading && <p className={styles.status}>正在回复…</p>}
      {unanswered && !loading && <div className={styles.status}>
        {error || '上一条消息尚未收到回复。'} <button type="button" onClick={() => send(history[history.length - 1].content, true)}>重试</button>
      </div>}
    </div>
    <form className={styles.composer} onSubmit={e => { e.preventDefault(); void send(draft); }}>
      <textarea ref={input} rows={2} aria-label="输入消息" maxLength={1500} placeholder="写下你的问题…"
        value={draft} onChange={e => setDraft(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && e.nativeEvent.keyCode !== 229) {
            e.preventDefault(); void send(draft);
          }
        }} />
      {loading ? <button type="button" aria-label="停止回复" title="停止回复" onClick={stop}><Square size={14} /></button> :
        <button type="submit" aria-label="发送消息" title="发送消息" disabled={!draft.trim()}><ArrowUp size={19} /></button>}
    </form>
  </div>;
}
