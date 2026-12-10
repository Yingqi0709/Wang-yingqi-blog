import { Orbit } from 'lucide-react';
import { escortCount, escortPosition, mainEngineCount } from './formation';
import styles from './modeling.module.css';

type Props = { time: number; yaw: number; pitch: number };
const degrees = (radians: number) => Math.round(radians * 180 / Math.PI);

export default function FleetDisplay({ time, yaw, pitch }: Props) {
  const bearing = (degrees(yaw) % 360 + 360) % 360;
  return <>
    <h2 className={styles.displayTitle}><Orbit size={17} aria-hidden="true" />编队态势</h2>
    <div className={styles.fleetCount}><strong>{String(escortCount + 1).padStart(2, '0')}</strong><span>艘在编</span></div>
    <svg className={styles.radar} viewBox="0 0 200 150" role="img" aria-label="护航编队俯视图，金色为主舰，蓝色为僚机">
      <g transform="translate(100 75)">
        <g fill="none" stroke="var(--screen-line)" strokeWidth=".8">
          {[21, 41, 62].map(r => <circle key={r} r={r} />)}
          <path d="M-80 0H80 M0-72V72" strokeDasharray="3 4"/>
          <path d="M-44-44L44 44 M-44 44L44-44" strokeDasharray="1 5"/>
        </g>
        <g fill="none" stroke="var(--screen-blue)">
          {Array.from({ length: 48 }, (_, i) => <path key={i} d={i % 4 ? 'M0-65v2' : 'M0-68v5'} opacity={i % 4 ? '.36' : '.76'} transform={`rotate(${i * 7.5})`} />)}
        </g>
        <g transform={`rotate(${degrees(yaw)})`}>
          {Array.from({length: escortCount}, (_, i) => {
            const [x, , z] = escortPosition(i, time);
            const dx = x * 76, dy = z * 76;
            return <g key={i}>
              <path d={`M0 0L${dx} ${dy}`} fill="none" stroke="var(--screen-blue)" strokeOpacity=".45" strokeDasharray="3 3"/>
              <g transform={`translate(${dx} ${dy})`} fill="var(--screen-blue)">
                <circle r="7" opacity=".18"/><path d="M-5 0L4-2.8L2 0L4 2.8Z" />
              </g>
            </g>;
          })}
          <g fill="var(--screen-gold)"><circle r="12" opacity=".13"/><path d="M-10 0L7-4L5 0L7 4Z"/></g>
        </g>
      </g>
    </svg>
    <div className={styles.legend}>
      <span><i/>主舰 × 1</span><span><i/>{'僚机 × ' + escortCount}</span>
    </div>
    <dl className={styles.readings}>
      <div><dt>主舰引擎</dt><dd>{mainEngineCount} 组</dd></div>
      <div><dt>观察方位</dt><dd>{String(bearing).padStart(3,'0')}°</dd></div>
      <div><dt>视角仰角</dt><dd>{degrees(pitch)}°</dd></div>
    </dl>
  </>;
}
