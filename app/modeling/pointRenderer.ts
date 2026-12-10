import { fitFleet } from './framing';

type Draw = (width: number, height: number, dpr: number, yaw: number, pitch: number, dark: boolean) => void;
type Renderer = { draw: Draw; dispose: () => void };

const vertexSource = `
  attribute vec3 position;
  uniform vec4 rotation;
  uniform vec2 scale;
  uniform float pixelSize;
  varying float grain;
  varying float depth;
  void main() {
    float horizontal = position.x * rotation.x - position.z * rotation.y;
    float forward = position.x * rotation.y + position.z * rotation.x;
    depth = forward * rotation.z + position.y * rotation.w;
    float vertical = position.y * rotation.z - forward * rotation.w;
    gl_Position = vec4(vec2(horizontal, vertical) * scale, 0.0, 1.0);
    grain = fract(sin(dot(position, vec3(53.3, 183.6, 97.1))) * 981.217);
    gl_PointSize = max(1.0, pixelSize * (0.76 + grain * 0.58));
  }
`;

const fragmentSource = `
  precision mediump float;
  uniform vec3 amber;
  uniform vec3 gold;
  uniform vec3 glint;
  varying float grain;
  varying float depth;
  void main() {
    float level = clamp(grain * 0.73 + depth * 0.38 + 0.24, 0.0, 1.0);
    vec3 color = mix(amber, gold, smoothstep(0.14, 0.82, level));
    color = mix(color, glint, smoothstep(0.76, 1.0, level));
    gl_FragColor = vec4(color, 0.39 + level * 0.60);
  }
`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('无法初始化点云着色器');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    throw new Error('无法编译点云着色器');
  }
  return shader;
}

function initialize(gl: WebGLRenderingContext, points: Float32Array) {
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  if (!program || !buffer) throw new Error('无法初始化点云图层');
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    gl.deleteBuffer(buffer);
    throw new Error('无法建立点云图层');
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
  const attribute = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(attribute);
  gl.vertexAttribPointer(attribute, 3, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  const location = (name: string) => gl.getUniformLocation(program, name);
  return { program, buffer, rotation: location('rotation'), scale: location('scale'),
    size: location('pixelSize'), amber: location('amber'), gold: location('gold'), glint: location('glint') };
}

function resize(canvas: HTMLCanvasElement, width: number, height: number, dpr: number) {
  const w = Math.max(1, Math.round(width * dpr));
  const h = Math.max(1, Math.round(height * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
}

function softwareRenderer(canvas: HTMLCanvasElement, points: Float32Array): Renderer {
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) throw new Error('当前浏览器不支持点云显示');
  // Interleave four tonal groups once to avoid changing the paint for each particle.
  const groups: number[][] = [[], [], [], []];
  for (let i = 0; i < points.length; i += 3) {
    const hash = Math.sin(points[i]*53.3 + points[i+1]*183.6 + points[i+2]*97.1)*981.217;
    groups[Math.floor((hash-Math.floor(hash))*4)].push(i);
  }
  return {
    draw(width, height, dpr, yaw, pitch, dark) {
      if (width <= 0 || height <= 0) return;
      resize(canvas, width, height, dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const colors = dark ? ['#b87715', '#edae21', '#ffd32d', '#fff68b'] : ['#794306', '#9c6007', '#bc7f10', '#db9a15'];
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const scale = fitFleet(width, height, yaw, pitch);
      const stride = Math.max(1, Math.ceil((points.length/3) / (width < 640 ? 17000 : 34000)));
      for (let group = 0; group < groups.length; group++) {
        ctx.fillStyle = colors[group];
        ctx.globalAlpha = .48 + group*.13;
        const size = Math.max(.65, Math.min(1.65, width/900)) * (.82 + group*.12);
        const indices = groups[group];
        for (let j = 0; j < indices.length; j += stride) {
          const i = indices[j];
          const x = points[i], y = points[i+1], z = points[i+2];
          const forward = x*sy + z*cy;
          ctx.fillRect(width*.5+(x*cy-z*sy)*scale, height*.5+(forward*sp-y*cp)*scale, size, size);
        }
      }
      ctx.globalAlpha = 1;
    },
    dispose() { ctx.clearRect(0, 0, canvas.width, canvas.height); },
  };
}

export function createPointRenderer(canvas: HTMLCanvasElement, positions: Float32Array): Renderer {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return softwareRenderer(canvas, positions);
  let resources = initialize(gl, positions);
  let last: Parameters<Draw> | undefined;
  const draw: Draw = (width, height, dpr, yaw, pitch, dark) => {
    if (width <= 0 || height <= 0 || gl.isContextLost()) return;
    last = [width, height, dpr, yaw, pitch, dark];
    resize(canvas, width, height, dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const scale = fitFleet(width, height, yaw, pitch);
    gl.uniform2f(resources.scale, 2*scale/width, 2*scale/height);
    gl.uniform4f(resources.rotation, Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch));
    gl.uniform1f(resources.size, dpr * Math.max(.72, Math.min(1.72, width/850)));
    gl.uniform3f(resources.amber, dark ? .77 : .44, dark ? .47 : .23, .025);
    gl.uniform3f(resources.gold, dark ? 1 : .70, dark ? .82 : .44, dark ? .13 : .035);
    gl.uniform3f(resources.glint, dark ? 1 : .90, dark ? .98 : .68, dark ? .65 : .11);
    gl.drawArrays(gl.POINTS, 0, positions.length/3);
  };
  const onLost = (event: Event) => event.preventDefault();
  const onRestored = () => { resources = initialize(gl, positions); if (last) draw(...last); };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);
  return {
    draw,
    dispose() {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      gl.deleteBuffer(resources.buffer);
      gl.deleteProgram(resources.program);
    },
  };
}
