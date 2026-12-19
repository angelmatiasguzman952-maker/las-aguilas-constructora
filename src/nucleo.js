import * as T from 'three';
export { T };
import { clamp, soft, seg, lerp, still, phone, pinned } from './base.js';
export { clamp, soft, seg, lerp, still, phone, pinned };
export const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; } }, { passive: true });

let gl = null, env = null, v = null;
export function start() {
  try { gl = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return false; }
  gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.08; gl.setPixelRatio(1);
  gl.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); document.documentElement.classList.remove('tres'); });
  const s = new T.Scene(), p = new T.PMREMGenerator(gl); s.background = new T.Color('#14171c');
  const panel = (c, i, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel('#ffffff', 11, 9, 2.2, 0, 8, 2); panel('#eef3ff', 7, 1.2, 10, -8, 2, 3); panel('#fff0da', 6, 1.6, 9, 8, 2, 0); panel('#ffffff', 1.6, 12, .8, 0, 0, 9); panel('#ffffff', 3, 10, .5, 0, -3, 8); panel('#9db8ff', 2.5, 7, 1.5, -4, 4, -9); panel('#3a4048', 1, 14, 14, 0, -7, 0);
  env = p.fromScene(s, .035).texture; p.dispose(); return true;
}
export function scene(canvas, { fov = 32, z = 10, key = 2.4 } = {}) {
  const s = new T.Scene(), cam = new T.PerspectiveCamera(fov, 1, .1, 100); s.environment = env; s.environmentIntensity = .9; cam.position.z = z;
  const k = new T.DirectionalLight('#fff3e0', key); k.position.set(4, 7, 5); s.add(k);
  v = { canvas, cx: canvas.getContext('2d'), s, cam, key: k, on: false, w: 0, h: 0, aspect: 1, tick: null };
  new IntersectionObserver(e => { v.on = e[0].isIntersecting; }).observe(canvas); return v;
}
let cap = 1.75, slow = 0;
function fit() {
  const W = v.canvas.clientWidth, H = v.canvas.clientHeight; if (!W || !H) return false;
  const d = Math.min(devicePixelRatio || 1, cap, Math.sqrt(2.6e6 / (W * H))), w = Math.round(W * d), h = Math.round(H * d);
  if (w !== v.w || h !== v.h) { v.w = v.canvas.width = w; v.h = v.canvas.height = h; v.aspect = v.cam.aspect = w / h; v.cam.updateProjectionMatrix(); gl.setSize(w, h, false); }
  return true;
}
/** Solo dibuja mientras el lienzo esta a la vista. */
export function render(t, dt) {
  if (!v?.on || !v.tick || !fit()) return;
  mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 4); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 4);
  v.tick(t, dt); gl.render(v.s, v.cam); v.cx.clearRect(0, 0, v.w, v.h); v.cx.drawImage(gl.domElement, 0, 0);
  // si el equipo no alcanza, baja la resolucion antes que la fluidez
  if (dt > .03) { if (++slow > 45 && cap > .8) { cap *= .8; slow = 0; } } else slow = Math.max(0, slow - .5);
}
export const compila = () => gl.compileAsync(v.s, v.cam).catch(() => { });
