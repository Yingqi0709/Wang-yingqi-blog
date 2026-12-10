'use client';

import { useEffect, useRef, useState } from 'react';
import { MousePointer2, Pause, Play, RotateCcw, ScanLine } from 'lucide-react';
import { useTheme } from '../../components/ThemeProvider';
import { createPointRenderer } from './pointRenderer';
import { createFormation } from './formation';
import HullDisplay from './HullDisplay';
import FleetDisplay from './FleetDisplay';
import styles from './modeling.module.css';

const home = { yaw: -.52, pitch: .47 };
const limitPitch = (value: number) => Math.max(-1.32, Math.min(1.32, value));

function normalizedCloud(buffer: ArrayBuffer) {
  if (!buffer.byteLength || buffer.byteLength % 12) throw new Error('Invalid model');
  const points = new Float32Array(buffer);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i++) {
    const axis = i % 3;
    lo[axis] = Math.min(lo[axis], points[i]);
    hi[axis] = Math.max(hi[axis], points[i]);
  }
  const center = lo.map((n,i) => (n + hi[i]) / 2);
  const length = (hi[0] - lo[0]) / 2;
  for (let i = 0; i < points.length; i++) {
    const axis = i % 3;
    points[i] = (points[i] - center[axis]) / length * (axis === 0 ? -1 : 1);
  }
  return points;
}

export default function ShipViewer() {
  const { isDark } = useTheme();
  const dark = useRef(isDark);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const effectsRef = useRef<HTMLCanvasElement>(null);
  const camera = useRef({ ...home });
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const invalidate = useRef<() => void>(() => {});
  const [playing, setPlaying] = useState(true);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [attempt,setAttempt] = useState(0);
  const [positions, setPositions] = useState<Float32Array | null>(null);
  const [telemetry, setTelemetry] = useState({ ...home, time: 0 });
  const animate = useRef(true);

  useEffect(() => {
    dark.current = isDark;
    invalidate.current();
  }, [isDark]);

  useEffect(() => {
    const canvas = canvasRef.current!, effects = effectsRef.current!;
    const controller = new AbortController();
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const effectContext = effects.getContext('2d');
    const fleet = createFormation();
    let renderer: ReturnType<typeof createPointRenderer> | undefined;
    let frame = 0, last = 0, elapsed = 0, onScreen = true;
    let lastReadout = -Infinity;
    let w = 0, h = 0, dpr = 1;
    function schedule() {
      if (!frame && onScreen && !document.hidden && renderer) frame = requestAnimationFrame(draw);
    }
    function draw(now: number) {
      frame = 0;
      if (!renderer || !effectContext || !w || !h) return;
      const dt = last ? Math.min((now-last)/1000,.06) : 0;
      last = now;
      if (animate.current && !drag.current) {
        elapsed += dt;
        camera.current.yaw += dt * .065;
      }
      const { yaw, pitch } = camera.current;
      renderer.draw(w,h,dpr,yaw,pitch,dark.current);
      effectContext.clearRect(0,0,w,h);
      fleet.draw(effectContext,w,h,yaw,pitch,dark.current,elapsed);
      if (now - lastReadout >= 150 || !animate.current || drag.current) {
        setTelemetry({ yaw, pitch, time: elapsed });
        lastReadout = now;
      }
      if (animate.current && !drag.current) schedule();
    }
    function size() {
      w=canvas.clientWidth; h=canvas.clientHeight; dpr=Math.min(2,devicePixelRatio || 1);
      effects.width=Math.round(w*dpr); effects.height=Math.round(h*dpr);
      effectContext?.setTransform(dpr,0,0,dpr,0,0);
      schedule();
    }
    function resetMotion() {
      animate.current = !motion.matches;
      setPlaying(animate.current);
      schedule();
    }
    function visible() {
      last=0;
      if (onScreen && !document.hidden) schedule();
      else { cancelAnimationFrame(frame); frame=0; }
    }
    async function load() {
      try {
        const response = await fetch('/media/end-01.bin', { signal: controller.signal });
        if (!response.ok || !effectContext) throw new Error('Model unavailable');
        const positions = normalizedCloud(await response.arrayBuffer());
        if (controller.signal.aborted) return;
        renderer = createPointRenderer(canvas, positions);
        setPositions(positions);
        setStatus('ready');
        size();
      } catch {
        if (!controller.signal.aborted) setStatus('failed');
      }
    }
    function lost(event: Event) {
      event.preventDefault();
      cancelAnimationFrame(frame); frame = 0;
      setStatus('failed');
    }
    canvas.addEventListener('webglcontextlost', lost);
    invalidate.current = schedule;
    const resize = new ResizeObserver(size);
    resize.observe(canvas);
    const visibility = new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting; visible();});
    visibility.observe(canvas);
    document.addEventListener('visibilitychange',visible);
    motion.addEventListener('change',resetMotion);
    resetMotion();
    void load();
    return () => {
      controller.abort();
      cancelAnimationFrame(frame);
      resize.disconnect(); visibility.disconnect(); renderer?.dispose();
      canvas.removeEventListener('webglcontextlost',lost);
      document.removeEventListener('visibilitychange',visible);
      motion.removeEventListener('change',resetMotion);
      invalidate.current=()=>{};
    };
  }, [attempt]);

  function release(id: number) {
    if (drag.current?.id===id) { drag.current=null; invalidate.current(); }
  }
  return <section className={styles.viewer} aria-label="太空战舰三维模型">
    <aside className={`${styles.panel} ${styles.hullPanel} backdrop-blur-xl`} aria-label="舰体扫描屏">
      <h2 className={styles.displayTitle}><ScanLine size={17} aria-hidden="true"/>舰体扫描</h2>
      <HullDisplay positions={positions}/>
    </aside>
    <div className={styles.stage}>
    <canvas key={attempt} ref={canvasRef} className={styles.canvas} tabIndex={0} aria-label="战舰模型视图" aria-describedby="model-help"
      onPointerDown={event=>{
        if (!event.isPrimary || event.button!==0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current={id:event.pointerId,x:event.clientX,y:event.clientY};
      }}
      onPointerMove={event=>{
        const previous=drag.current;
        if(previous?.id!==event.pointerId) return;
        camera.current.yaw+=(event.clientX-previous.x)*.008;
        camera.current.pitch=limitPitch(camera.current.pitch+(event.clientY-previous.y)*.008);
        previous.x=event.clientX; previous.y=event.clientY;
        invalidate.current();
      }}
      onPointerUp={event=>release(event.pointerId)} onPointerCancel={event=>release(event.pointerId)}
      onLostPointerCapture={event=>release(event.pointerId)}
      onKeyDown={event=>{
        switch(event.key) {
          case 'ArrowLeft': camera.current.yaw-=.10; break;
          case 'ArrowRight': camera.current.yaw+=.10; break;
          case 'ArrowUp': camera.current.pitch=limitPitch(camera.current.pitch+.10); break;
          case 'ArrowDown': camera.current.pitch=limitPitch(camera.current.pitch-.10); break;
          default: return;
        }
        event.preventDefault(); invalidate.current();
      }} />
    <canvas ref={effectsRef} className={styles.effects} aria-hidden="true" />
    {status !== 'ready' && <div className={styles.notice} role="status">
      {status === 'loading' ? '正在载入舰队…' : <>模型未能载入。<button type="button" onClick={()=>{setStatus('loading'); setAttempt(n=>n+1);}}>重新载入</button></>}
    </div>}
    </div>
    <aside className={`${styles.panel} ${styles.fleetPanel} backdrop-blur-xl`} aria-label="编队态势屏">
      <FleetDisplay {...telemetry}/>
    </aside>
    <footer className={styles.bar}>
      <p id="model-help"><MousePointer2 size={15} aria-hidden="true" />拖动旋转<span className="sr-only">，也可聚焦模型后使用方向键调整视角。</span></p>
      <div>
        <button type="button" onClick={()=>{
          animate.current=!animate.current; setPlaying(animate.current); invalidate.current();
        }}>{playing?<Pause size={15}/>:<Play size={15}/>} {playing?'暂停旋转':'自动旋转'}</button>
        <button type="button" onClick={()=>{ camera.current={...home}; invalidate.current(); }}><RotateCcw size={15}/>复位视角</button>
      </div>
    </footer>
  </section>;
}
