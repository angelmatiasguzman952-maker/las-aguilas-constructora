import Lenis from 'lenis';
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
// Scroll suave solo con raton; en tactil manda el del telefono.
export const lenis = matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(pointer:fine)').matches ? null : new Lenis({ lerp: .11, anchors: true });
export const ir = y => lenis ? lenis.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y, behavior: 'smooth' });
