import { buildShip, engineCenters, type Tone } from './starship';
import { fitFleet } from './framing';

type Position = [number, number, number];
type ScreenPoint = [number, number];

const escorts: Position[] = [[-.39, .09, -.63], [.16, -.09, .57], [.48, .13, -.48]];
const nozzles: Position[] = [[.773, -.066, -.105], [.773, -.066, .105], [.995, -.069, 0]];
export const escortCount = escorts.length;
export const mainEngineCount = nozzles.length;

export function escortPosition(i: number, time: number): Position {
  const [x, y, z] = escorts[i];
  return [x + .017 * Math.sin(time * .44 + i * 2.5),
    y + .010 * Math.sin(time * .61 + i), z + .012 * Math.cos(time * .46 + i * 2)];
}
const escortScale = .037;
const colors: Record<Tone, [string, string]> = {
  ice: ['#056d9a', '#6fd6ef'], blue: ['#36588d', '#789bdf'], light: ['#165485', '#e4faff'],
  dim: ['#50678a', '#53769c'], violet: ['#664cad', '#bb9dff'],
};

// A soft outer plume and a concentrated ion core both contract into the nozzle
// when viewed straight from behind. The sparks travel along the projected axis.
function exhaust(
  ctx: CanvasRenderingContext2D, start: ScreenPoint, end: ScreenPoint,
  radius: number, time: number, phase: number, dark: boolean, sparks: number,
) {
  const dx = end[0] - start[0], dy = end[1] - start[1];
  const length = Math.hypot(dx, dy);
  const pulse = .96 + .04 * Math.sin(time * 4.7 + phase);
  ctx.save();
  ctx.translate(start[0], start[1]);
  ctx.rotate(Math.atan2(dy, dx));
  const extent = Math.max(radius, length) * pulse;
  function glow(x: number, rx: number, ry: number, stops: [number, string][]) {
    ctx.save();
    ctx.translate(x, 0);
    ctx.scale(rx, ry);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [offset, color] of stops) gradient.addColorStop(offset, color);
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  glow(extent * .35, extent * .65, radius * 1.5, [
    [0, dark ? '#6a63ffae' : '#6b4cdeb0'], [.44, '#744bde74'], [1, '#7546ef00'],
  ]);
  glow(extent * .18, extent * .31, radius * .65, [
    [0, '#beedffff'], [.42, '#669fffd6'], [1, '#687aff00'],
  ]);
  glow(0, radius * .56, radius * .74, [[0, '#f3f7ff'], [.55, '#97d4ffba'], [1, '#5990ff00']]);
  for (let i = 0; i < sparks; i++) {
    const t = (time * .57 + i * .618034 + phase) % 1;
    const offset = Math.sin(i * 17.1 + phase) * radius * (.3 + .5 * t);
    ctx.fillStyle = i % 3 ? '#a8a2ff' : '#aad9ff';
    ctx.globalAlpha = .72 * (1 - t);
    ctx.fillRect(t * extent, offset, Math.max(.8, radius * .16), Math.max(.65, radius * .07));
  }
  ctx.restore();
}

export function createFormation() {
  // Rasterise the small model once per view angle, then instance the three escorts.
  const source = buildShip();
  const groups = (Object.keys(colors) as Tone[]).map(tone => ({
    tone, points: source.filter((p, i) => p.tone === tone && i % 2 === 0),
  }));
  const stamp = document.createElement('canvas');
  const paint = stamp.getContext('2d');
  let lastScale = -1, lastYaw = NaN, lastPitch = NaN, lastDark = false, lastDpr = 0;
  return {
    draw(ctx: CanvasRenderingContext2D, width: number, height: number, yaw: number, pitch: number, dark: boolean, time: number) {
      const scale = fitFleet(width, height, yaw, pitch);
      if (scale <= 0) return;
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      function project(x: number, y: number, z: number): ScreenPoint {
        return [width * .5 + scale * (x * cy - z * sy), height * .5 + scale * ((x * sy + z * cy) * sp - y * cp)];
      }
      nozzles.forEach(([x, y, z], i) => {
        const length = i === 2 ? .16 : .32;
        exhaust(ctx, project(x, y, z), project(x + length, y, z + z * .07), Math.max(2.2, scale * .018), time, i * .77, dark, 25);
      });
      if (!paint) return;
      const size = Math.ceil(scale * .52) + 6;
      const dpr = ctx.getTransform().a || 1;
      if (lastScale !== scale || lastYaw !== yaw || lastPitch !== pitch || lastDark !== dark || lastDpr !== dpr) {
        const physicalSize = Math.ceil(size * dpr);
        if (stamp.width !== physicalSize || stamp.height !== physicalSize) stamp.width = stamp.height = physicalSize;
        paint.setTransform(dpr, 0, 0, dpr, 0, 0);
        paint.clearRect(0, 0, size, size);
        const spacing = Math.max(.64, Math.min(1.45, scale * .0028));
        for (const {tone, points} of groups) {
          paint.fillStyle = colors[tone][dark ? 1 : 0];
          paint.globalAlpha = tone === 'dim' ? .45 : .88;
          for (const {position: [x, y, z], size: dot} of points) {
            const px = (-x * cy - z * sy) * escortScale * scale + size * .5;
            const py = ((-x * sy + z * cy) * sp - y * cp) * escortScale * scale + size * .5;
            paint.fillRect(px, py, spacing * dot, spacing * dot);
          }
        }
        lastScale = scale; lastYaw = yaw; lastPitch = pitch; lastDark = dark; lastDpr = dpr;
      }
      escorts.forEach((_, i) => {
        const [x, y, z] = escortPosition(i, time);
        const [px, py] = project(x, y, z);
        for (const [nx, ny, nz] of engineCenters) {
          const sx = x - nx * escortScale, ey = y + ny * escortScale, ez = z + nz * escortScale;
          const length = Math.abs(nz) > 1 ? .046 : .073;
          exhaust(ctx, project(sx, ey, ez), project(sx + length, ey, ez), Math.max(.9, scale * .0065), time, i + nz + 3, dark, 0);
        }
        ctx.drawImage(stamp, px - size * .5, py - size * .5, size, size);
      });
    },
  };
}
