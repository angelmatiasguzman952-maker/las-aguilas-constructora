import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);
export { gsap, ScrollTrigger };

export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const soft = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const seg = (p, a, b) => clamp((p - a) / (b - a));
export const lerp = (a, b, t) => a + (b - a) * t;
// «still»: el equipo pide menos movimiento y el visitante no ha pulsado «Ver con animaciones» (la clase la pone index.html)
export const still = !document.documentElement.classList.contains('anima');
export const phone = matchMedia('(max-width:900px),(max-aspect-ratio:1/1)');
export const fino = matchMedia('(pointer:fine)').matches;
// Equipo modesto o datos limitados: sin 3D ni secuencias pesadas.
export const modesto = !!(navigator.connection?.saveData || (navigator.deviceMemory && navigator.deviceMemory < 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4));

/* Desplazamiento suave solo con raton; en tactil manda el del telefono. Un solo reloj (GSAP) para todo. */
export const lenis = still || !fino ? null : new Lenis({ lerp: .11, anchors: true });
if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
export const ir = destino => {
  const el = typeof destino === 'string' ? $(destino) : destino; if (!el) return;
  lenis ? lenis.scrollTo(el, { duration: 1.4 }) : el.scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
};
/** Progreso 0-1 de una seccion alta mientras su escenario fijo esta en pantalla. */
export const pinned = el => { if (still) return 1; const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
