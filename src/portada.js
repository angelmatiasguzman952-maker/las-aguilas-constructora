import { $, $$, ir } from './base.js';
import { clamp, still, phone as tall } from './nucleo.js';

/* ---------- Portada: cuadros 0-119 con el scroll, 120-239 dia y noche ---------- */
const INTRO = 22, BUILT = 119, DAY = 143, NIGHT = 238, FPS = 15;
const hero = $('.hero'), cv = $('#film'), cx = cv.getContext('2d', { alpha: false });
let listo = false; export const soltar = () => { listo = true; };
let set = tall.matches ? 'm' : 'd', imgs = [], cur = still ? BUILT : 0, goal = null, intro = !still, dirty = true, visible = true;

/** Lee un paquete de cuadros (ver cuadros.mjs) y los va entregando conforme llegan. */
async function paquete(n, own, aviso) {
  for (let intento = 1; intento <= 4 && own === imgs; intento++) try {
    const r = await fetch(`f/${set}${n}.bin`); if (!r.ok) throw r.status;
    const rd = r.body.getReader(); let buf = new Uint8Array(0), cab = null, k = 0;
    for (;;) {
      const { done, value } = await rd.read(); if (own !== imgs) { rd.cancel(); return; }
      if (value) { const b = new Uint8Array(buf.length + value.length); b.set(buf); b.set(value, buf.length); buf = b; }
      if (!cab && buf.length >= 4) { const v = new DataView(buf.buffer), c = v.getUint32(0, true), fin = 4 + 6 * c; if (buf.length >= fin) { cab = Array.from({ length: c }, (_, i) => [v.getUint16(4 + 6 * i, true), v.getUint32(6 + 6 * i, true)]); buf = buf.slice(fin); } }
      let o = 0; while (cab && k < cab.length && buf.length - o >= cab[k][1]) { const [i, l] = cab[k++]; own[i] = { blob: new Blob([buf.subarray(o, o + l)], { type: 'image/webp' }) }; o += l; dirty = true; if (k === 6) aviso?.(); }
      if (o) buf = buf.slice(o); if (done) { if (!cab || k < cab.length) throw 'incompleto'; return; }
    }
  } catch { await new Promise(ok => setTimeout(ok, 700 * intento)); }
}
// Solo se guardan decodificados los cuadros vecinos: fuera del hilo principal y sin llenar la memoria del telefono.
const CERCA = 9, mapas = new Map();
function ventana() {
  const c = Math.round(cur), own = imgs;
  for (const [i, m] of mapas) if (m && Math.abs(i - c) > CERCA + 4) { m.close(); mapas.delete(i); }
  for (let k = 0, n = 0; k <= CERCA && n < 6; k++) for (const i of k ? [c + k, c - k] : [c]) {
    const x = own[i]?.blob; if (!x || mapas.has(i)) continue; n++; mapas.set(i, null);
    createImageBitmap(x).then(m => { if (own !== imgs) { m.close(); return; } mapas.set(i, m); dirty = true; }, () => mapas.delete(i));
  }
}
export async function loadAll(primero) { const own = imgs; await paquete(1, own, primero); if (clock.length) await paquete(2, own); }
const near = i => { for (let k = 0; k < CERCA + 6; k++) { const m = mapas.get(i - k) ?? mapas.get(i + k); if (m) return m; } };

export function sizeHero() {
  const d = Math.min(devicePixelRatio || 1, 2);
  cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; dirty = true;
  const s = tall.matches ? 'm' : 'd';
  if (s !== set) { set = s; imgs = []; mapas.forEach(m => m?.close()); mapas.clear(); loadAll(); }
}
function put(im, a) {
  const W = cv.width, H = cv.height, w = im.width, h = im.height;
  cx.globalAlpha = a;
  if (set === 'd') { const k = Math.max(W / w, H / h); cx.drawImage(im, (W - w * k) * .62, (H - h * k) / 2, w * k, h * k); return; }
  const k = Math.max(W / w, H * .5 / h), dw = w * k, dh = h * k;
  cx.drawImage(im, (W - dw) * .5, H * .9 - dh, dw, dh);
}
function draw() {
  const a = Math.floor(cur), f = cur - a, A = near(a), B = mapas.get(a + 1);
  if (!A) return;
  cx.globalAlpha = 1; cx.fillStyle = '#0a0d12'; cx.fillRect(0, 0, cv.width, cv.height);
  put(A, 1); if (f > .02 && B && A === mapas.get(a)) put(B, f);
  if (set === 'm') { // funde los bordes de la imagen con el fondo
    const H = cv.height, top = H * .9 - Math.max(cv.width, H * .5); cx.globalAlpha = 1;
    let g = cx.createLinearGradient(0, top - 2, 0, top + H * .2); g.addColorStop(0, '#0a0d12'); g.addColorStop(1, '#0a0d1200');
    cx.fillStyle = g; cx.fillRect(0, top - 2, cv.width, H * .2 + 4);
    g = cx.createLinearGradient(0, H * .78, 0, H * .9); g.addColorStop(0, '#0a0d1200'); g.addColorStop(1, '#0a0d12');
    cx.fillStyle = g; cx.fillRect(0, H * .78, cv.width, H * .14);
  }
}
const prog = () => clamp(scrollY / (hero.offsetHeight - innerHeight));
const lines = $$('.line'), steps = $$('.steps button'), clock = $$('.clock button');
const CUT = [0, .16, .5, .86];
export function uiHero() {
  const p = prog();
  const s = p < .14 ? 0 : p < .47 ? 1 : p < .84 ? 2 : 3;
  lines.forEach((l, i) => { l.classList.toggle('on', i === s); l.classList.toggle('past', i < s); });
  steps.forEach((b, i) => b.style.setProperty('--p', clamp((p - CUT[i]) / ((CUT[i + 1] ?? .97) - CUT[i]))));
  hero.classList.toggle('moved', p > .02);
}
function mark() { clock.forEach(b => b.setAttribute('aria-pressed', goal === (b.dataset.t === 'day' ? DAY : NIGHT))); }
clock.forEach(b => b.onclick = () => { goal = b.dataset.t === 'day' ? DAY : NIGHT; mark(); });
steps.forEach((b, i) => b.onclick = () => ir([0, .3, .66, .95][i] * (hero.offsetHeight - innerHeight)));

export function tickHero(dt) {
  if (visible) {
    const p = prog(), was = cur;
    if (p > .003) intro = false;
    if (intro) { if (listo && mapas.get(Math.floor(cur) + 1)) cur = Math.min(INTRO, cur + dt * 9); if (cur >= INTRO) intro = false; }
    else {
      const built = INTRO + clamp(p / .9) * (BUILT - INTRO);
      if (clock.length && p >= .93 && goal === null) { goal = DAY; mark(); }
      if (p < .88 && goal !== null) { goal = null; mark(); }
      const to = goal ?? built;
      if (goal !== null && cur >= BUILT - 1) { const st = dt * FPS * 1.5; cur = still ? to : cur < to ? Math.min(to, cur + st) : Math.max(to, cur - st); }
      else cur += (to - cur) * (still ? 1 : 1 - Math.exp(-dt * 9));
      if (Math.abs(to - cur) < .01) cur = to;
    }
    ventana(); if (cur !== was || dirty) { dirty = false; draw(); }
  }
}
new IntersectionObserver(e => visible = e[0].isIntersecting).observe(hero);

