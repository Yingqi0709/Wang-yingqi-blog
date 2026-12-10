import { useMemo } from 'react';
import styles from './HullDisplay.module.css';

const profileBins = 88;
const distributionBins = 24;
const graphWidth = 204;

function measureHull(positions: Float32Array) {
  const count = positions.length / 3;
  const top = new Float32Array(profileBins).fill(Infinity);
  const bottom = new Float32Array(profileBins).fill(-Infinity);
  const distribution = new Uint32Array(distributionBins);
  const samples: string[] = [];
  const sampleStep = Math.max(1, Math.floor(count / 1250));

  for (let i = 0; i < count; i++) {
    // The viewer normalizes the longitudinal axis from bow (-1) to stern (+1).
    const along = Math.max(0, Math.min(1, (positions[i * 3] + 1) / 2));
    const bin = Math.min(profileBins - 1, Math.floor(along * profileBins));
    const y = 39 - positions[i * 3 + 1] * graphWidth / 2;
    top[bin] = Math.min(top[bin], y);
    bottom[bin] = Math.max(bottom[bin], y);
    distribution[Math.min(distributionBins - 1, Math.floor(along * distributionBins))]++;
    if (i % sampleStep === 0) {
      samples.push(`M${(8 + along * graphWidth).toFixed(1)} ${y.toFixed(1)}h.45`);
    }
  }

  const upper: string[] = [];
  const lower: string[] = [];
  for (let i = 0; i < profileBins; i++) {
    if (!Number.isFinite(top[i])) continue;
    const x = (8 + (i + .5) * graphWidth / profileBins).toFixed(1);
    upper.push(`${x},${top[i].toFixed(1)}`);
    lower.push(`${x},${bottom[i].toFixed(1)}`);
  }
  const peak = Math.max(1, ...distribution);
  return {
    count,
    profile: upper.concat(lower.reverse()).join(' '),
    samples: samples.join(''),
    density: Array.from(distribution, n => n / peak),
  };
}

export default function HullDisplay({ positions }: { positions: Float32Array | null }) {
  const hull = useMemo(() => positions?.length ? measureHull(positions) : null, [positions]);

  return <div className={styles.readout}>
    <figure className={styles.profile}>
      <figcaption>舰体侧视图</figcaption>
      <svg viewBox="0 0 220 78" aria-hidden="true" focusable="false">
        <path className={styles.grid} d="M8 19.5H212 M8 39H212 M8 58.5H212 M42 7V71 M76 7V71 M110 7V71 M144 7V71 M178 7V71" />
        <path className={styles.brackets} d="M6 17V7H16 M204 7H214V17 M214 61V71H204 M16 71H6V61" />
        {hull && <>
          <polygon points={hull.profile} className={styles.silhouette} />
          <path d={hull.samples} className={styles.samples} />
        </>}
      </svg>
    </figure>
    <dl className={styles.metric}>
      <dt>舰体点数</dt>
      <dd>{hull ? hull.count.toLocaleString('zh-CN') : '—'}</dd>
    </dl>
    <figure className={styles.distribution}>
      <figcaption>纵向点云分布</figcaption>
      <svg viewBox="0 0 220 25" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path className={styles.grid} d="M0 24.5H220" />
        {hull?.density.map((ratio, i) => {
          const height = ratio * 22;
          return <rect key={i} x={i * 220 / distributionBins} y={24 - height} width="6" height={height} rx=".7" />;
        })}
      </svg>
      <div className={styles.axis}><span>舰首</span><span>舰尾</span></div>
    </figure>
  </div>;
}
