'use client';

import Image from 'next/image';
import { ChevronDown, Flower2 } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import styles from './BlogCompanion.module.css';

const character = '雷电将军';
const portraits = {
  harp: { file: 'harp-extended', line: '听，琴音落下时，鸣神岛的雷声也静了。' },
  violet: { file: 'violet-extended', line: '团子牛奶？既然你带来了，就坐下一起尝尝吧。' },
};
type Portrait = keyof typeof portraits;
type Position = { x: number; y: number };
type Preferences = { portrait: Portrait; resting: boolean; position: Position | null };
const defaults: Preferences = { portrait: 'harp', resting: false, position: null };
const storageKey = 'blog-companion-v1';
const clamp = (n: number) => Math.min(1, Math.max(0, n));

function restore(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (!saved) return defaults;
    return {
      // Older versions stored the seated pose at index 2.
      portrait: saved.portrait === 'violet' || saved.portrait === 2 ? 'violet' : 'harp',
      resting: saved.resting === true,
      position: Number.isFinite(saved.position?.x) && Number.isFinite(saved.position?.y)
        ? { x: clamp(saved.position.x), y: clamp(saved.position.y) } : null,
    };
  } catch { return defaults; }
}

export default function BlogCompanion() {
  const [prefs, setPrefs] = useState<Preferences | null>(null);
  const [moving, setMoving] = useState<Position | null>(null);
  const [line, setLine] = useState('');
  const root = useRef<HTMLElement>(null);
  const portraitButton = useRef<HTMLButtonElement>(null);
  const wakeButton = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ id: number; startX: number; startY: number; dx: number; dy: number; last: Position | null } | null>(null);
  const dragged = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setPrefs(restore()));
    return () => { cancelAnimationFrame(frame); clearTimeout(timer.current); };
  }, []);

  if (!prefs) return null;
  const { portrait, resting } = prefs;
  const position = moving ?? prefs.position;
  const placement = position && { '--x': position.x, '--y': position.y } as CSSProperties;

  function save(next: Preferences) {
    setPrefs(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Storage may be disabled. */ }
  }

  function moveTo(left: number, top: number): Position {
    const { width, height } = root.current!.getBoundingClientRect();
    const viewport = document.documentElement;
    // Store fractions of the usable space, so resizing keeps the pet on screen.
    return {
      x: clamp((left - 8) / Math.max(1, viewport.clientWidth - width - 16)),
      y: clamp((top - 8) / Math.max(1, viewport.clientHeight - height - 16)),
    };
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    const bounds = root.current!.getBoundingClientRect();
    dragged.current = false;
    drag.current = { id: event.pointerId, startX: event.clientX, startY: event.clientY,
      dx: event.clientX - bounds.left, dy: event.clientY - bounds.top, last: null };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || event.pointerId !== d.id) return;
    if (!d.last && Math.hypot(event.clientX - d.startX, event.clientY - d.startY) < 5) return;
    dragged.current = true;
    d.last = moveTo(event.clientX - d.dx, event.clientY - d.dy);
    setMoving(d.last);
  }

  function finishDrag(event: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || event.pointerId !== d.id) return;
    if (d.last && event.type === 'pointerup') save({ ...prefs!, position: d.last });
    drag.current = null;
    setMoving(null);
  }

  function toggleRest() {
    clearTimeout(timer.current);
    setLine('');
    save({ ...prefs!, resting: !resting });
    requestAnimationFrame(() => (resting ? portraitButton : wakeButton).current?.focus({ preventScroll: true }));
  }

  const face = portraits[portrait];
  return (
    <aside ref={root} className={styles.companion} aria-label={`《原神》${character}桌宠`}
      data-resting={resting} data-moving={!!moving} data-placed={!!position}
      data-left={position ? position.x < .5 : undefined} data-below={position && position.y < .4}
      style={placement || undefined}>
      {resting ? (
        <button ref={wakeButton} type="button" className={styles.wake} aria-label={`唤回${character}`} title={`唤回${character}`} onClick={toggleRest}>
          <Flower2 size={21} aria-hidden="true" />
        </button>
      ) : (
        <>
          <button ref={portraitButton} type="button" className={styles.figure} aria-label={`和${character}互动，切换姿态`}
            title="点我互动 · 拖动换位置" onPointerDown={startDrag} onPointerMove={moveDrag}
            onPointerUp={finishDrag} onPointerCancel={finishDrag} onLostPointerCapture={finishDrag}
            onKeyDown={event => {
              const directions: Record<string, [number, number]> = {
                ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16],
              };
              const step = directions[event.key];
              if (!step) return;
              event.preventDefault();
              const bounds = root.current!.getBoundingClientRect();
              save({ ...prefs, position: moveTo(bounds.left + step[0], bounds.top + step[1]) });
            }}
            onClick={event => {
              if (event.detail && dragged.current) return;
              const next = portrait === 'harp' ? 'violet' : 'harp';
              save({ ...prefs, portrait: next });
              setLine(portraits[next].line);
              clearTimeout(timer.current);
              timer.current = setTimeout(() => setLine(''), 3800);
            }}>
            <span className={styles.float}>
              <Image key={face.file} className={styles.sprite} src={'/images/companion/' + face.file + '.webp'}
                alt="" fill sizes="(max-width: 767px) 105px, 180px" draggable={false} />
            </span>
          </button>
          <button type="button" className={styles.fold} aria-label={`收起${character}`} title={`收起${character}`} onClick={toggleRest}>
            <span>{character}</span><ChevronDown size={12} aria-hidden="true" />
          </button>
          <span className={styles.bubble} role="status">{line}</span>
        </>
      )}
    </aside>
  );
}
