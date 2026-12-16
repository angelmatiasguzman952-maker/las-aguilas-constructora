import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
export { T };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = x => 1 - (1 - clamp(x)) ** 3;
export const soft = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const back = x => { x = clamp(x) - 1; return 1 + 2.3 * x ** 3 + 1.3 * x ** 2; };
export const seg = (p, a, b) => clamp((p - a) / (b - a));
export const lerp = (a, b, t) => a + (b - a) * t;
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const phone = matchMedia('(max-width:900px),(max-aspect-ratio:1/1)');
export const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; } }, { passive: true });

// Un solo contexto WebGL: cada seccion copia su cuadro a un lienzo propio.
let gl = null, env = null; const views = [];
export function start() {
  try { gl = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return false; }
  gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.08; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.shadowMap.autoUpdate = false; gl.setPixelRatio(1); gl.localClippingEnabled = true;
  gl.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); document.documentElement.classList.remove('tres'); });
  const s = new T.Scene(), p = new T.PMREMGenerator(gl); s.background = new T.Color('#0b0f15');
  const panel = (c, i, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel('#ffffff', 9, 7, 3, 0, 8, 1); panel('#dfe9ff', 5, 2, 8, -8, 2, 3); panel('#ffd9a0', 6, 2, 7, 8, 2, -2); panel('#ffffff', 2.4, 9, 2, 0, 1, 9); panel('#ff3b30', 1.6, 5, 1.4, 2, -5, -6); panel('#8fb4ff', 2.2, 6, 2, -3, 3, -9); panel('#5a6472', 1, 14, 14, 0, -7, 0);
  env = p.fromScene(s, .035).texture; p.dispose(); return true;
}
export const logoTex = () => { const t = new T.TextureLoader().load('img/logo.webp'); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.flipY = false; return t; };
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), cache = {};
const pide = (n, i = 1) => loader.loadAsync(`m/${n}.glb`).catch(e => { if (i > 3) throw e; return new Promise(ok => setTimeout(ok, 700 * i)).then(() => pide(n, i + 1)); });
export function model(n, shadows = false) {
  cache[n] ??= pide(n);
  return cache[n].then(g => {
    const o = g.scene.clone(true);
    o.traverse(k => {
      if (!k.isMesh) return; k.castShadow = k.receiveShadow = shadows; const m = k.material;
      if (m.name === 'logo') { m.map ??= logoTex(); m.transparent = true; m.alphaTest = .4; m.color.set('#fff'); m.polygonOffset = true; m.polygonOffsetFactor = -2; }
      if (m.name === 'vidrio') { m.envMapIntensity = 1.9; }
    }); return o;
  });
}
export function scene(canvas, { fov = 32, z = 10, shadows = false, key = 2.4 } = {}) {
  const s = new T.Scene(), cam = new T.PerspectiveCamera(fov, 1, .1, 100); s.environment = env; s.environmentIntensity = .8; cam.position.z = z;
  const k = new T.DirectionalLight('#fff3e0', key); k.position.set(4, 7, 5); s.add(k, k.target);
  if (shadows) { k.castShadow = true; k.shadow.mapSize.set(1024, 1024); Object.assign(k.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 22 }); k.shadow.bias = -.0006; k.shadow.normalBias = .06; k.shadow.radius = 4; }
  const v = { canvas, cx: canvas.getContext('2d'), s, cam, key: k, on: false, w: 0, h: 0, aspect: 1, tick: null, dirty: true };
  new IntersectionObserver(e => { v.on = e[0].isIntersecting; }, { rootMargin: '12% 0px' }).observe(canvas); views.push(v); return v;
}
let cap = 1.75;
function fit(v) {
  const W = v.canvas.clientWidth, H = v.canvas.clientHeight; if (!W || !H) return false;
  const d = Math.min(devicePixelRatio || 1, cap, Math.sqrt(2.6e6 / (W * H))), w = Math.round(W * d), h = Math.round(H * d);
  if (w !== v.w || h !== v.h) { v.w = v.canvas.width = w; v.h = v.canvas.height = h; v.aspect = v.cam.aspect = w / h; v.cam.updateProjectionMatrix(); v.resize?.(v); }
  return true;
}
let slow = 0, turno = 0;
export function render(t, dt) {
  mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 4); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 4);
  let any = false; turno++;
  for (const v of views) {
    if (!v.on || !v.tick || !fit(v)) continue; any = true; if (v.tick(t, dt, v) === false) continue;
    const c = gl.domElement; if (c.width < v.w || c.height < v.h) gl.setSize(Math.max(c.width, v.w), Math.max(c.height, v.h), false);
    const y = c.height - v.h; gl.setViewport(0, y, v.w, v.h); gl.setScissor(0, y, v.w, v.h); gl.setScissorTest(true);
    gl.shadowMap.needsUpdate = !phone.matches || turno & 1; // en telefono las sombras van a medio ritmo
    gl.render(v.s, v.cam); v.cx.clearRect(0, 0, v.w, v.h); v.cx.drawImage(c, 0, 0, v.w, v.h, 0, 0, v.w, v.h);
  }
  // si el equipo no alcanza, baja la resolucion antes que la fluidez
  if (any && dt > .03) { if (++slow > 45 && cap > .8) { cap *= .8; slow = 0; } } else slow = Math.max(0, slow - .5);
}
export const progress = el => { const r = el.getBoundingClientRect(); return clamp((innerHeight - r.top) / (innerHeight + r.height)); };
export const compila = v => gl.compileAsync(v.s, v.cam).catch(() => { });
export const pinned = el => { if (still) return 1; const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
