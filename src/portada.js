import { $, $$, still, phone, modesto, gsap } from './base.js';

/* Portada: la obra se levanta sola, en bucle. Video 16:9 en escritorio y 4:3 en telefono; imagen fija con movimiento reducido o datos limitados. */
const raiz = document.documentElement, video = $('.hero-video');
export const modo = still || navigator.connection?.saveData ? 'fija' : phone.matches || modesto ? 'movil' : 'escritorio';
raiz.classList.toggle('secuencia', modo === 'escritorio');
const FASES = [0, 1.9, 3.9, 5.6]; // segundo en que empieza cada fase del video
const imagen = src => new Promise(ok => { const i = new Image(); i.onload = i.onerror = ok; i.src = src; });

/** Pantalla de carga: solo en la primera visita de la sesion; el porcentaje cuenta archivos reales. */
export function carga() {
  const r = [document.fonts?.load('700 1em "Space Grotesk"'), document.fonts?.load('400 1em Inter'), imagen('v/portada.jpg')].filter(Boolean);
  const n = $('.load-n'), cota = $('.load-cota'); let hechos = 0;
  const pinta = () => { const p = hechos / r.length; n.textContent = String(Math.round(p * 100)).padStart(3, '0'); cota.style.setProperty('--p', p); };
  r.forEach(x => x.then(() => { hechos++; pinta(); })); pinta();
  const mostrando = raiz.classList.contains('cargando'), t0 = performance.now();
  return Promise.race([Promise.all(r), new Promise(ok => setTimeout(ok, 2600))]).then(() => new Promise(ok => {
    const falta = mostrando && performance.now() - t0 > 350 ? Math.max(0, 1150 - (performance.now() - t0)) : 0;
    setTimeout(() => { raiz.classList.add('lista'); try { sessionStorage.setItem('visto', 1); } catch { } setTimeout(() => raiz.classList.remove('cargando'), 950); ok(); }, still ? 0 : falta);
  }));
}

export function portada() {
  if (modo === 'fija') return;
  const b = $('.hero-pausa'), fases = $$('.hero-esc li'), stage = $('.hero-stage'), pct = $('.hero-pct');
  let quieto = false, visto = true, fase = -1;
  $$('source', video).forEach(s => { if (+s.dataset.ancho === (modo === 'escritorio' ? 1 : 0)) s.src = s.dataset.src; else s.remove(); });
  video.preload = 'auto'; video.load();
  const pon = () => { b.setAttribute('aria-pressed', quieto); b.setAttribute('aria-label', quieto ? 'Reproducir el video' : 'Pausar el video'); };
  const intenta = () => video.play().then(() => video.classList.add('on')).catch(() => { quieto = true; pon(); });
  b.hidden = false; b.onclick = () => { quieto = !quieto; pon(); quieto ? video.pause() : intenta(); }; pon();
  new IntersectionObserver(e => { visto = e[0].isIntersecting; if (!quieto) visto ? intenta() : video.pause(); }).observe(video);
  if (modo === 'escritorio') gsap.ticker.add(() => {
    if (!visto || !video.duration) return;
    const t = video.currentTime, p = Math.min(1, t / (video.duration * .8));
    stage.style.setProperty('--p', p.toFixed(3)); pct.textContent = String(Math.round(p * 100)).padStart(2, '0');
    let f = 0; FASES.forEach((x, i) => { if (t >= x) f = i; }); if (f !== fase) { fase = f; fases.forEach((li, i) => li.classList.toggle('on', i === f)); }
  });
}
