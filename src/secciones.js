import { $, $$ } from './base.js';
import { clamp, seg, soft, lerp, still, pinned } from './nucleo.js';
import { opiniones, correoLive } from './datos.js';
const visible = el => { const r = el.getBoundingClientRect(); return r.bottom > -60 && r.top < innerHeight + 60; };

/** Cambia la foto activa de una pila: la nueva sube sobre la anterior. */
function pila(fotos) {
  let act = 0; return i => { if (i === act) return; fotos.forEach((f, n) => { f.classList.toggle('antes', n === act); f.classList.toggle('on', n === i); }); act = i; };
}

/* Planos: dibujo, estructura y edificio, con la misma camara */
const pl = $('.plans'), plano = $('.plans .flat'), capas = $$('.plans .capa'), regla = $('.plans .regla'), fases = $$('.plans .ph');
/* Servicios */
const tr = $('.serv .track'), items = $$('.slist li'), foto = pila($$('.serv .foto'));

export function secciones() {
  if (still) return;
  if (visible(pl)) {
    const p = pinned(pl), f = seg(p, 0, .16), [a, b, c] = [seg(p, .24, .4), soft(seg(p, .44, .64)), soft(seg(p, .68, .9))];
    plano.style.clipPath = `inset(0 ${100 - f * 100}% 0 0)`; plano.style.opacity = 1 - seg(p, .22, .28);
    capas[0].style.clipPath = `inset(0 ${100 - a * 100}% 0 0)`; capas[0].style.opacity = 1 - seg(b, .7, 1) * .9;
    capas[1].style.clipPath = `inset(${100 - b * 100}% 0 0 0)`; capas[2].style.clipPath = `inset(${100 - c * 100}% 0 0 0)`;
    const n = c > 0 ? c : b; regla.style.opacity = n > 0 && n < 1 ? 1 : 0; regla.style.top = `${100 - n * 100}%`;
    fases.forEach((e, i) => e.classList.toggle('on', i === (p < .3 ? 0 : p < .66 ? 1 : 2)));
  }
  if (visible(tr)) {
    const p = pinned(tr) * 4, i = Math.min(3, Math.floor(p)); foto(i);
    items.forEach((e, n) => { e.classList.toggle('on', n === i); e.style.setProperty('--p', clamp(p - n)); });
  }
}

/* Cotizador: foto del tipo de obra y su planta a escala junto a una referencia conocida */
const fc = pila($$('.maq .foto')), huella = $('#huella'), refs = $$('#escala [data-largo]');
const PROP = [1.8, 1.5, 1.2, 1.4, 6]; // largo / ancho de la planta segun el tipo
export function maqueta(tipo, m2, talla) {
  fc(tipo); $('.maq').style.setProperty('--z', lerp(1, 1.18, talla));
  const ancho = Math.sqrt(m2 / PROP[tipo]), largo = ancho * PROP[tipo], lleno = lerp(.42, 1, talla), e = Math.min(392 * lleno / largo, 112 * lleno / ancho), w = largo * e, h = ancho * e;
  huella.setAttribute('width', w); huella.setAttribute('height', h); huella.setAttribute('x', 200 - w / 2); huella.setAttribute('y', 60 - h / 2);
  const r = m2 < 600 ? 0 : m2 < 10000 || tipo === 4 ? 1 : 2;
  refs.forEach((g, n) => { g.style.display = n === r ? '' : 'none'; if (n === r) g.setAttribute('transform', `translate(${200 - g.dataset.largo * e / 2} ${60 - g.dataset.ancho * e / 2}) scale(${e})`); });
  const n = x => Math.round(x).toLocaleString('es-MX');
  $('#escala-t').textContent = `Unos ${n(largo)} × ${n(ancho)} m en planta, junto a ${['un auto', 'un tráiler', 'una cancha de futbol'][r]} a la misma escala.`;
}

/* Datos que esperan confirmacion del cliente */
export function pendientes() {
  const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; e.textContent = s; return e; };
  if (opiniones.length) {
    const s = $('#opiniones'); s.hidden = false;
    $('ul', s).append(...opiniones.map(o => { const li = document.createElement('li'), st = el('p', 'estrellas', '★'.repeat(o.estrellas)); st.setAttribute('role', 'img'); st.setAttribute('aria-label', `${o.estrellas} de 5 estrellas`); li.append(st, el('blockquote', '', o.texto), el('h3', '', o.nombre), el('p', '', o.perfil)); return li; }));
  }
  if (correoLive) { const p = document.createElement('p'), a = el('a', '', correoLive); a.href = `mailto:${correoLive}`; p.append(a); $('#correos').append(p); }
  const n = $('#anios'); n.dataset.n = new Date().getFullYear() - 2009; n.textContent = n.dataset.n;
}
