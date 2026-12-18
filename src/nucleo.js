import * as T from 'three';
export { T };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const soft = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const seg = (p, a, b) => clamp((p - a) / (b - a));
export const lerp = (a, b, t) => a + (b - a) * t;
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const phone = matchMedia('(max-width:900px),(max-aspect-ratio:1/1)');
export const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; } }, { passive: true });

let gl = null, env = null, v = null;
export function start() {
  try { gl = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return false; }
  gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.08; gl.setPixelRatio(1);
  gl.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); document.documentElement.classList.remove('tres'); });
  const s = new T.Scene(), p = new T.PMREMGenerator(gl); s.background = new T.Color('#39424d');
  const panel = (c, i, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel('#ffffff', 9, 7, 3, 0, 8, 1); panel('#dfe9ff', 5, 2, 8, -8, 2, 3); panel('#ffe9cc', 5, 2, 7, 8, 2, -2); panel('#ffffff', 2.4, 9, 2, 0, 1, 9); panel('#a9c2ff', 2.2, 6, 2, -3, 3, -9); panel('#8d97a3', 1, 14, 14, 0, -7, 0);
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
export const pinned = el => { if (still) return 1; const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
