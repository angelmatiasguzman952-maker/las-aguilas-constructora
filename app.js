const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tall = matchMedia('(max-width:900px),(max-aspect-ratio:1/1)');

/* ---------- Portada: cuadros 0-119 con el scroll, 120-239 dia y noche ---------- */
const INTRO = 22, BUILT = 119, DAY = 143, NIGHT = 238, FPS = 15;
const hero = $('.hero'), cv = $('#film'), cx = cv.getContext('2d', { alpha: false });
let set = tall.matches ? 'm' : 'd', imgs = [], cur = still ? BUILT : 0, goal = null, intro = !still, dirty = true, visible = true;

function load(i) {
  if (imgs[i]) return imgs[i].ready;
  const im = new Image(), own = imgs; own[i] = im;
  im.ready = new Promise(ok => {
    im.onload = () => { im.ok = true; dirty = true; ok(); };
    im.onerror = () => { own[i] = undefined; ok(); };
  });
  im.src = `f/${set}/${String(i).padStart(3, '0')}.webp`;
  return im.ready;
}
async function loadAll() {
  const own = imgs, order = [];
  for (let i = 0; i <= INTRO; i++) order.push(i);
  for (const st of [8, 4, 2, 1]) for (let i = 0; i <= BUILT; i += st) order.push(i);
  order.push(DAY, NIGHT);
  for (const st of [4, 2, 1]) for (let i = BUILT; i <= NIGHT; i += st) order.push(i);
  const q = [...new Set(order)];
  const worker = async () => { while (q.length && own === imgs) await load(q.shift()); };
  await Promise.all(Array.from({ length: 8 }, worker));
}
const near = i => { for (let k = 0; k < 240; k++) { if (imgs[i - k]?.ok) return imgs[i - k]; if (imgs[i + k]?.ok) return imgs[i + k]; } };

function size() {
  const d = Math.min(devicePixelRatio || 1, 2);
  cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; dirty = true;
  const s = tall.matches ? 'm' : 'd';
  if (s !== set) { set = s; imgs = []; loadAll(); }
}
function put(im, a) {
  const W = cv.width, H = cv.height, w = im.naturalWidth, h = im.naturalHeight;
  cx.globalAlpha = a;
  if (set === 'd') { const k = Math.max(W / w, H / h); cx.drawImage(im, (W - w * k) * .62, (H - h * k) / 2, w * k, h * k); return; }
  const k = Math.max(W / w, H * .5 / h), dw = w * k, dh = h * k;
  cx.drawImage(im, (W - dw) * .5, H * .9 - dh, dw, dh);
}
function draw() {
  const a = Math.floor(cur), f = cur - a, A = near(a), B = imgs[a + 1];
  if (!A) return;
  cx.globalAlpha = 1; cx.fillStyle = '#0a0d12'; cx.fillRect(0, 0, cv.width, cv.height);
  put(A, 1); if (f > .02 && B?.ok && A === imgs[a]) put(B, f);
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
function ui(p) {
  const s = p < .14 ? 0 : p < .47 ? 1 : p < .84 ? 2 : 3;
  lines.forEach((l, i) => { l.classList.toggle('on', i === s); l.classList.toggle('past', i < s); });
  steps.forEach((b, i) => b.style.setProperty('--p', clamp((p - CUT[i]) / ((CUT[i + 1] ?? .97) - CUT[i]))));
  hero.classList.toggle('moved', p > .02);
}
function mark() { clock.forEach(b => b.setAttribute('aria-pressed', goal === (b.dataset.t === 'day' ? DAY : NIGHT))); }
clock.forEach(b => b.onclick = () => { goal = b.dataset.t === 'day' ? DAY : NIGHT; mark(); });
steps.forEach((b, i) => b.onclick = () => scrollTo({ top: [0, .3, .66, .95][i] * (hero.offsetHeight - innerHeight) }));

let last = 0;
function tick(t) {
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
  if (visible) {
    const p = prog(), was = cur;
    if (p > .003) intro = false;
    if (intro) { if (imgs[Math.floor(cur) + 1]?.ok) cur = Math.min(INTRO, cur + dt * 9); if (cur >= INTRO) intro = false; }
    else {
      const built = INTRO + clamp(p / .9) * (BUILT - INTRO);
      if (p >= .93 && goal === null) { goal = DAY; mark(); }
      if (p < .88 && goal !== null) { goal = null; mark(); }
      const to = goal ?? built;
      if (goal !== null && cur >= BUILT - 1) { const st = dt * FPS * 1.5; cur = still ? to : cur < to ? Math.min(to, cur + st) : Math.max(to, cur - st); }
      else cur += (to - cur) * (still ? 1 : 1 - Math.exp(-dt * 9));
      if (Math.abs(to - cur) < .01) cur = to;
    }
    if (cur !== was || dirty) { dirty = false; draw(); }
  }
  requestAnimationFrame(tick);
}
new IntersectionObserver(e => visible = e[0].isIntersecting).observe(hero);

/* ---------- Obras: riel horizontal. Planos: se dibujan con el scroll ---------- */
const works = $('.works'), rail = $('.rail'), list = $('.rail ul'), plans = $('.plans'), [pa, pb] = $$('.sheet img'), pen = $('.pen');
let run = 0;
function measure() {
  size();
  const pin = !tall.matches && !still && innerHeight > 600;
  works.classList.toggle('pinned', pin); list.style.transform = '';
  run = pin ? list.scrollWidth - innerWidth : 0; rail.scrollLeft = 0;
  works.style.setProperty('--len', `${innerHeight + run}px`);
  onScroll();
}
function onScroll() {
  ui(prog());
  $('#top').classList.toggle('solid', scrollY > hero.offsetHeight - 80);
  if (run) list.style.transform = `translate3d(${-clamp(-works.getBoundingClientRect().top, 0, run)}px,0,0)`;
  const r = plans.getBoundingClientRect(), p = still ? .5 : clamp((innerHeight * .6 - r.top) / (r.height - innerHeight * .5));
  const a = clamp(p / .42), b = clamp((p - .52) / .4);
  pa.style.clipPath = `inset(0 ${100 - a * 100}% 0 ${b * 100}%)`; pb.style.clipPath = `inset(0 ${100 - b * 100}% 0 0)`;
  const x = b > 0 ? b : a; pen.style.left = `${x * 100}%`; pen.style.opacity = x > 0 && x < 1 ? 1 : 0;
}
addEventListener('scroll', onScroll, { passive: true });
let rw = 0; addEventListener('resize', () => { if (innerWidth !== rw || !tall.matches) { rw = innerWidth; measure(); } });
rw = innerWidth; measure(); loadAll(); requestAnimationFrame(tick);

/* ---------- Entradas y cifras ---------- */
const io = new IntersectionObserver(es => {
  es.filter(e => e.isIntersecting).forEach((e, i) => {
    e.target.style.setProperty('--d', `${i * .08}s`); e.target.classList.add('in'); io.unobserve(e.target);
    const n = $('[data-n]', e.target); if (n && !still) count(n);
  });
}, { threshold: .15 });
$$('[data-r]').forEach(e => io.observe(e));
function count(el) {
  const end = +el.dataset.n, t0 = performance.now();
  (function f(t) { const k = clamp((t - t0) / 1600); el.textContent = Math.round(end * (1 - (1 - k) ** 4)).toLocaleString('es-MX'); if (k < 1) requestAnimationFrame(f); })(t0);
}

/* ---------- Menu, servicios, cotizador ---------- */
const bur = $('.burger'), nav = $('#nav');
const menu = o => { nav.classList.toggle('open', o); document.body.classList.toggle('lock', o); bur.setAttribute('aria-expanded', o); bur.setAttribute('aria-label', o ? 'Cerrar menú' : 'Abrir menú'); };
bur.onclick = () => menu(!nav.classList.contains('open'));
nav.onclick = e => e.target.closest('a') && menu(false);
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); bur.focus(); } });

const sp = $('#spic');
$$('.acc details').forEach(d => d.addEventListener('toggle', () => {
  if (!d.open) return;
  const im = new Image(); im.src = `img/${d.dataset.img}.webp`; sp.classList.add('out');
  Promise.all([im.decode().catch(() => { }), new Promise(r => setTimeout(r, 220))]).then(() => { if (d.open) sp.src = im.src; sp.classList.remove('out'); });
}));

const q = $('#q'), m2 = $('#m2');
function compose() {
  const raw = 20 * Math.pow(1000, m2.value / 100), st = raw < 200 ? 10 : raw < 1000 ? 50 : 500;
  const v = Math.round(raw / st) * st, f = new FormData(q), n = f.get('nombre').trim(), c = f.get('ciudad').trim();
  const sup = `${v.toLocaleString('es-MX')} m²`; $('#m2o').textContent = sup; m2.setAttribute('aria-valuetext', sup);
  const txt = `Hola, ${n ? `soy ${n} y ` : ''}quiero cotizar ${f.get('tipo')} de aproximadamente ${sup}${c ? ` en ${c}` : ''}.`;
  $('#msg').textContent = txt; $('#send').href = `https://wa.me/522222060341?text=${encodeURIComponent(txt)}`;
}
q.addEventListener('input', compose); q.addEventListener('submit', e => { e.preventDefault(); $('#send').click(); }); compose();
