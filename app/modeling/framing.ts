// Frame both the long prow and the wide escort formation, even when viewed end-on.
const volumes = [
  { x: 0, y: 0, z: 0, length: 1.17, height: .25, beam: .19 },
  { x: -.39, y: .09, z: -.63, length: .26, height: .08, beam: .10 },
  { x: .16, y: -.09, z: .57, length: .26, height: .08, beam: .10 },
  { x: .48, y: .13, z: -.48, length: .26, height: .08, beam: .10 },
];

export function fitFleet(width: number, height: number, yaw: number, pitch: number) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  let scale = width * .49;
  for (const v of volumes) {
    const w = Math.abs(v.x*cy-v.z*sy) + v.length*Math.abs(cy) + v.beam*Math.abs(sy);
    const h = Math.abs((v.x*sy+v.z*cy)*sp-v.y*cp)
      + v.length*Math.abs(sy*sp) + v.beam*Math.abs(cy*sp) + v.height*Math.abs(cp);
    scale = Math.min(scale, width*.48/w, height*.48/h);
  }
  return scale;
}
