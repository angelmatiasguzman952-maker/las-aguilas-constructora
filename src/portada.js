import { $ } from './base.js';
import { still } from './nucleo.js';

/* Portada: video en bucle, sin sonido. Se pausa fuera de pantalla y con el boton; con movimiento reducido arranca quieto. */
const v = $('#film'), b = $('.pausa');
let quieto = still;
const pon = () => { b.setAttribute('aria-pressed', quieto); b.setAttribute('aria-label', quieto ? 'Reproducir el video' : 'Pausar el video'); };
const intenta = () => v.play().catch(() => { quieto = true; pon(); }); // el navegador puede negar la reproduccion automatica
b.onclick = () => { quieto = !quieto; pon(); quieto ? v.pause() : intenta(); };
if (quieto) { v.removeAttribute('autoplay'); v.pause(); } pon();
new IntersectionObserver(e => { if (quieto) return; e[0].isIntersecting ? intenta() : v.pause(); }).observe(v);
/** Avisa cuando el video ya puede mostrarse (o ya mostro su portada fija). */
export const listo = () => new Promise(r => v.readyState >= 2 ? r() : (v.addEventListener('loadeddata', r, { once: true }), v.addEventListener('error', r, { once: true })));
