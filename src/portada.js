import { $, $$, still, phone, modesto, clamp, gsap, ScrollTrigger } from './base.js';

/* Portada. Tres modos:
   - secuencia: escritorio con equipo suficiente. 75 cuadros del render se dibujan en un lienzo segun el desplazamiento (reversible).
   - video: telefono. El video ligero en bucle (4:3), con boton de pausa.
   - fija: movimiento reducido o datos limitados. La imagen de la obra terminada. */
const raiz = document.documentElement, hero = $('.hero'), lienzo = $('.hero-canvas'), video = $('.hero-video');
const N = 75, cuadro = i => `v/seq/${String(i + 1).padStart(3, '0')}.webp`;
const CONSTRUYE = .82; // la obra termina al 82 % del recorrido; el resto es pausa sobre el edificio
const FASES = [0, 15, 31, 45]; // primer cuadro de cada fase: trazo, estructura, muros, terminada
const INTRO = 26; // al entrar, la obra se levanta sola hasta la estructura; el desplazamiento sigue desde ahi
export const modo = still || (modesto && phone.matches) || navigator.connection?.saveData ? 'fija' : phone.matches || modesto ? 'video' : 'secuencia';
raiz.classList.toggle('secuencia', modo === 'secuencia');

const fotos = new Array(N); let alListo = null;
function pide(i) {
  if (fotos[i]) return fotos[i].lista;
  const im = new Image(); im.decoding = 'async'; im.src = cuadro(i);
  const f = fotos[i] = { im, ok: false, lista: im.decode().then(() => { f.ok = true; alListo?.(i); }, () => { }) };
  return f.lista;
}

/** Recursos sin los cuales la primera pantalla se ve mal. La carga muestra su avance real. */
function esenciales() {
  const r = [document.fonts?.load('700 1em "Space Grotesk"'), document.fonts?.load('400 1em Inter')];
  if (modo === 'secuencia') for (let i = 0; i < 16; i += 8) r.push(pide(i));
  else r.push(imagen($('.hero-poster').currentSrc || 'v/seq/075.webp'));
  return r.filter(Boolean);
}
const imagen = src => new Promise(ok => { const i = new Image(); i.onload = i.onerror = ok; i.src = src; });

/** Pantalla de carga: solo en la primera visita de la sesion y solo si tarda; el porcentaje cuenta archivos reales. */
export function carga() {
  const r = esenciales(), total = r.length, n = $('.load-n'), cota = $('.load-cota'); let hechos = 0;
  const pinta = () => { const p = hechos / total; n.textContent = String(Math.round(p * 100)).padStart(3, '0'); cota.style.setProperty('--p', p); };
  r.forEach(x => x.then(() => { hechos++; pinta(); })); pinta();
  const mostrando = raiz.classList.contains('cargando'), t0 = performance.now();
  const todo = Promise.race([Promise.all(r), new Promise(ok => setTimeout(ok, 2600))]);
  return todo.then(() => new Promise(ok => {
    // si la carga llego a verse, deja ver el aguila completa (~1.1 s); si no, entra de inmediato
    const visto = mostrando && performance.now() - t0 > 350 ? Math.max(0, 1150 - (performance.now() - t0)) : 0;
    setTimeout(() => { raiz.classList.add('lista'); try { sessionStorage.setItem('visto', 1); } catch { } setTimeout(() => raiz.classList.remove('cargando'), 950); ok(); }, still ? 0 : visto);
  }));
}

export function portada() {
  if (modo === 'secuencia') secuencia();
  else if (modo === 'video') bucle();
}

function secuencia() {
  const cx = lienzo.getContext('2d', { alpha: false }), fases = $$('.hero-esc li'), stage = $('.hero-stage'), pct = $('.hero-pct');
  let w = 0, h = 0, actual = -1, objetivo = 0, fase = -1;
  // orden de carga: uno de cada ocho, luego de cuatro, de dos y el resto; asi siempre hay un cuadro cercano
  [8, 4, 2, 1].forEach(paso => { for (let i = 0; i < N; i += paso) setTimeout(() => pide(i), 0); });
  const mide = () => { const d = Math.min(devicePixelRatio || 1, 1.5); w = lienzo.width = Math.round(lienzo.clientWidth * d); h = lienzo.height = Math.round(lienzo.clientHeight * d); actual = -1; dibuja(); };
  function dibuja() {
    let i = objetivo, k = 0; while (k < N && !fotos[i]?.ok) { k++; i = objetivo + (k % 2 ? -(k + 1) / 2 : k / 2); i = clamp(Math.round(i), 0, N - 1); }
    if (!fotos[i]?.ok || i === actual) return; actual = i;
    const im = fotos[i].im, s = Math.max(w / im.naturalWidth, h / im.naturalHeight), dw = im.naturalWidth * s, dh = im.naturalHeight * s;
    cx.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh); lienzo.classList.add('on');
  }
  alListo = i => { if (actual < 0 || Math.abs(i - objetivo) < Math.abs(actual - objetivo)) { actual = -1; dibuja(); } };
  const intro = { k: 0 }; let ultimo = 0;
  gsap.to(intro, { k: 1, duration: 2.8, delay: .5, ease: 'power2.inOut', onUpdate: () => al(ultimo) });
  const al = p => {
    ultimo = p; const c = clamp(p / CONSTRUYE), base = INTRO * intro.k; objetivo = Math.round(base + c * (N - 1 - base)); dibuja();
    stage.style.setProperty('--p', (objetivo / (N - 1)).toFixed(4)); pct.textContent = String(Math.round(objetivo / (N - 1) * 100)).padStart(2, '0');
    let f = 0; FASES.forEach((x, n) => { if (objetivo >= x) f = n; }); if (f !== fase) { fase = f; fases.forEach((li, n) => li.classList.toggle('on', n === f)); }
    lienzo.style.transform = `scale(${(1.06 - c * .06).toFixed(4)})`;
  };
  ScrollTrigger.create({ trigger: hero, start: 'top top', end: 'bottom bottom', onUpdate: s => al(s.progress), onRefresh: s => al(s.progress) });
  new ResizeObserver(mide).observe(lienzo); mide(); al(0);
}

function bucle() {
  const b = $('.hero-pausa'); let quieto = false;
  $$('source', video).forEach(s => { s.src = s.dataset.src; }); video.preload = 'auto'; video.load();
  const pon = () => { b.setAttribute('aria-pressed', quieto); b.setAttribute('aria-label', quieto ? 'Reproducir el video' : 'Pausar el video'); };
  const intenta = () => video.play().then(() => video.classList.add('on')).catch(() => { quieto = true; pon(); });
  b.hidden = false; b.onclick = () => { quieto = !quieto; pon(); quieto ? video.pause() : intenta(); }; pon();
  video.addEventListener('loadeddata', () => video.classList.add('on'), { once: true });
  new IntersectionObserver(e => { if (quieto) return; e[0].isIntersecting ? intenta() : video.pause(); }).observe(video);
}
