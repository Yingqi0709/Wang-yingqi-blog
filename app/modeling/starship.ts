import { addBridge } from './bridge';

type V = [number, number, number];
export type Tone = 'ice' | 'blue' | 'dim' | 'light' | 'violet';
export type Particle = { position: V; tone: Tone; size: number };
export const engineCenters: V[] = [[-4.62, -.03, -.61], [-4.62, -.03, .61], [-4.98, .02, -1.38], [-4.98, .02, 1.38]];

export function buildShip() {
  const points: Particle[] = [];
  let seed = 329;
  function random() {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    return (seed >>> 0) / 4294967296;
  }
  const mix = (a: V, b: V, t: number): V => [
    a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t,
  ];
  function edge(a: V, b: V, tone: Tone = 'ice', spacing = .066) {
    const count = Math.max(1, Math.ceil(Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]) / spacing));
    for (let i = 0; i < count; i++) {
      points.push({ position: mix(a, b, i/count), tone, size: .78 + random() * .50 });
    }
  }
  function loop(vertices: V[], tone: Tone, spacing = .066) {
    vertices.forEach((v, i) => edge(v, vertices[(i+1) % vertices.length], tone, spacing));
  }
  // Across each station, a raised deck ridge breaks toward two hard chines and a narrow keel.
  const stations = [
    [-4.57, .92, .34, -.48], [-3.68, 1.18, .45, -.59], [-2.20, 1.29, .53, -.64],
    [-.35, 1.14, .42, -.55], [1.38, .91, .32, -.40], [3.18, .62, .22, -.27],
    [4.82, .29, .12, -.14], [5.98, .015, .03, .015],
  ];
  const rings = stations.map(([x, beam, deck, keel]): V[] => [
    [x, deck, 0], [x, deck * .83, beam * .63], [x, .045, beam],
    [x, keel * .54, beam * .93], [x, keel, beam * .42], [x, keel * 1.18, 0],
    [x, keel, -beam * .42], [x, keel * .54, -beam * .93], [x, .045, -beam], [x, deck * .83, -beam * .63],
  ]);
  rings.forEach((ring, s) => {
    loop(ring, s === 0 ? 'ice' : 'blue', .10);
    if (s === rings.length-1) return;
    const next = rings[s+1];
    ring.forEach((v, k) => {
      const j = (k+1) % ring.length;
      edge(v, next[k], k === 0 || k === 2 || k === 8 ? 'light' : 'ice');
      // Small panels and staggered portholes leave open space between ribs.
      for (const t of [.22, .55, .84]) {
        const a = mix(v, next[k], t), b = mix(ring[j], next[j], t);
        edge(a, mix(a, b, .72), 'dim', .095);
      }
      if (k === 2 || k === 7) edge(mix(v, ring[j], .40), mix(next[k], next[j], .40), 'ice', .13);
      for (let n = 0; n < 14; n++) {
        const t = random();
        points.push({position: mix(mix(v, next[k],t), mix(ring[j],next[j],t),random()), tone:'dim', size:.62});
      }
    });
  });

  // Swept hangar wings connect the hull to two narrow, stepped outboard nacelles.
  for (const side of [-1, 1]) {
    const wing: V[] = [[1.35,.13,.77],[-.45,.19,1.46],[-3.48,.12,1.9],[-4.31,-.04,1.55],[-3.52,-.04,.88]]
      .map(([x,y,z])=>[x,y,z*side]);
    loop(wing, 'ice');
    const lower = wing.map(([x,y,z]): V=>[x,y-.21,z]);
    loop(lower,'blue');
    wing.forEach((v,i)=>edge(v,lower[i],'blue'));
    for (let i=1;i<=12;i++) {
      const t=i/14;
      edge(mix(wing[0],wing[4],t),mix(wing[1],wing[2],t),'dim',.09);
    }
    const pod: V[][] = [[-.62,.07],[-2.45,.22],[-4.36,.29],[-4.91,.24]].map(([x,r]) =>
      Array.from({length:8},(_,i): V => [x,.02+Math.sin(i*Math.PI/4)*r,side*1.38+Math.cos(i*Math.PI/4)*r]));
    pod.forEach((ring,i)=>{ loop(ring,'ice'); if(i)ring.forEach((v,j)=>edge(pod[i-1][j],v,j%2?'blue':'ice')); });
    // Forward deck channels trace the taper of the prow.
    const channel: V[] = [[.22,.45,.29],[1.52,.35,.30],[3.52,.23,.18],[5.50,.078,.035]].map(([x,y,z])=>[x,y,z*side]);
    for (let i=1;i<channel.length;i++) edge(channel[i-1],channel[i],'ice',.045);
  }
  addBridge(edge);
  for (const [x,y,z] of engineCenters) {
    const r = Math.abs(z)>1 ? .205 : .285;
    for (const [offset, radius, tone] of [[.25,r*1.05,'ice'],[0,r,'violet'],[-.065,r*.79,'light']] as const) {
      const ring = Array.from({length:30},(_,i): V=>[x+offset,y+Math.sin(i*Math.PI/15)*radius,z+Math.cos(i*Math.PI/15)*radius]);
      loop(ring,tone,.045);
    }
    for (let i=0;i<245;i++) {
      const t = random()**1.6, angle = random()*Math.PI*2;
      const spread = (1-t)*r*Math.sqrt(random());
      points.push({position:[x-.07-t*(Math.abs(z)>1?1.1:1.65), y+Math.sin(angle)*spread, z+Math.cos(angle)*spread],
        tone: t<.24?'light':t<.54?'ice':'violet',size:(1.04-.55*t)*(.65+.5*random())});
    }
  }
  return points;
}
