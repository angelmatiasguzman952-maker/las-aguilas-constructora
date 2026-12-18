import { $, $$, lenis, ir } from './base.js';
import { start, render, clamp, still, phone } from './nucleo.js';
import { listo } from './portada.js';
import { aguila, arma } from './escenas.js';
import { secciones, maqueta, pendientes } from './secciones.js';
const raiz = document.documentElement, tres = start(); raiz.classList.add('js'); raiz.classList.toggle('tres', tres); raiz.classList.toggle('calma', still);

/* carga: el aguila se dibuja mientras llega el video */
const min = new Promise(r => setTimeout(r, still ? 0 : 900)), max = new Promise(r => setTimeout(r, 3500));
Promise.race([Promise.all([min, listo()]), max]).then(() => { raiz.classList.remove('cargando'); raiz.classList.add('lista'); setTimeout(() => $('.load').remove(), 1400); });
if (tres) setTimeout(aguila, 1200);
pendientes();

/* titulares por palabras */
$$('[data-w]').forEach(h => {
  const w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), n = []; while (w.nextNode()) n.push(w.currentNode); let i = 0;
  n.forEach(t => { if (t.parentElement.tagName === 'EM') return; const f = document.createDocumentFragment(); t.data.split(/(\s+)/).forEach(s => { if (!s.trim()) { f.append(s); return; } const a = document.createElement('span'), b = document.createElement('span'); a.className = 'w'; b.textContent = s; b.style.setProperty('--i', i++); a.append(b); f.append(a); }); t.replaceWith(f); });
});

const works = $('.works'), list = $('.rail ul'), cards = $$('.rail li'), top = $('#top'), hero = $('.hero'); let run = 0, pin = false, alto = 0;
function measure() {
  alto = hero.offsetHeight; pin = !phone.matches && !still && innerHeight > 600; works.classList.toggle('pinned', pin); list.style.transform = '';
  run = pin ? list.scrollWidth - innerWidth : 0; $('.rail').scrollLeft = 0; works.style.setProperty('--len', `${innerHeight + run}px`); pos = -1;
}
const stage = $('.stage'); let sale = 0, pos = -1, ant = 0, sk = 0, vel = 0;
function cada(dt) {
  const y = scrollY; vel += ((y - ant) / Math.max(dt, .008) - vel) * Math.min(1, dt * 10); ant = y;
  const mov = y !== pos || Math.abs(vel) > 2; if (!mov) return; pos = y; secciones();
  top.classList.toggle('solid', y > alto - innerHeight * .96);
  if (!still) { const k = clamp((y - alto + innerHeight) / innerHeight); if (k !== sale) { sale = k; stage.style.transform = k ? `translateY(${k * 34}%)` : ''; stage.style.opacity = 1 - k * .75; } }
  if (!pin) return; const r = works.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50) return;
    list.style.transform = `translate3d(${-clamp(-r.top, 0, run)}px,0,0)`; sk += (clamp(vel / 2600, -1, 1) - sk) * .2;
    const rs = cards.map(c => c.offsetLeft + c.offsetWidth / 2); const x = clamp(-r.top, 0, run);
    cards.forEach((c, i) => { const k = clamp((rs[i] - x - innerWidth / 2) / innerWidth, -1, 1); c.style.transform = `perspective(1300px) translateZ(${-Math.abs(k) * 130}px) rotateY(${-k * 26}deg) skewX(${-sk * 3.5}deg)`; c.firstElementChild.style.objectPosition = `${50 + k * 38}% 50%`; });
}
addEventListener('resize', (w => () => { if (innerWidth !== w || !phone.matches) { w = innerWidth; measure(); } })(innerWidth)); measure(); document.fonts?.ready.then(measure); addEventListener('load', measure);
let last = 0;
requestAnimationFrame(function f(t) { const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; lenis?.raf(t); cada(dt); if (tres) render(t / 1000, dt); requestAnimationFrame(f); });

/* entradas y cifras */
const io = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach((e, i) => {
  e.target.style.setProperty('--d', `${i * .08}s`); e.target.classList.add('in'); io.unobserve(e.target); const n = $('[data-n]', e.target); if (n && !still) count(n);
}), { threshold: .2 });
$$('[data-r],[data-w]').forEach(e => io.observe(e));
function count(el) { const end = +el.dataset.n, t0 = performance.now(); (function f(t) { const k = clamp((t - t0) / 1900); el.textContent = Math.round(end * (1 - (1 - k) ** 4)).toLocaleString('es-MX'); if (k < 1) requestAnimationFrame(f); })(t0); }

/* menu */
const bur = $('.burger'), nav = $('#nav');
const menu = o => { nav.classList.toggle('open', o); document.body.classList.toggle('lock', o); bur.setAttribute('aria-expanded', o); bur.setAttribute('aria-label', o ? 'Cerrar menú' : 'Abrir menú'); };
bur.onclick = () => menu(!nav.classList.contains('open')); nav.onclick = e => { const a = e.target.closest('a'); if (!a) return; menu(false); if (a.hash === '#nosotros') arma(); };
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); bur.focus(); } });
const track = $('.serv .track'); $$('.slist button').forEach((b, i) => b.onclick = () => still || ir(track.getBoundingClientRect().top + scrollY + (track.offsetHeight - innerHeight) * (i + .7) / 4));
$$('.btn').forEach(b => b.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || still) return; const r = b.getBoundingClientRect(); b.style.translate = `${(e.clientX - r.left - r.width / 2) * .16}px ${(e.clientY - r.top - r.height / 2) * .22}px`; }));
$$('.btn').forEach(b => b.addEventListener('pointerleave', () => b.style.translate = ''));

/* cotizador: en telefono la foto va junto a los controles que la cambian */
const maq = $('.maq'), sitio = maq.parentElement, acomoda = () => phone.matches ? $('.rng').after(maq) : sitio.append(maq); acomoda(); phone.addEventListener('change', acomoda);
const q = $('#q'), m2 = $('#m2'), tipos = $$('[name=tipo]');
function compose() {
  const raw = 20 * Math.pow(1000, m2.value / 100), st = raw < 200 ? 10 : raw < 1000 ? 50 : 500, v = Math.round(raw / st) * st, f = new FormData(q), n = f.get('nombre').trim(), c = f.get('ciudad').trim();
  const sup = `${v.toLocaleString('es-MX')} m²`; $('#m2o').textContent = sup; m2.setAttribute('aria-valuetext', sup); maqueta(tipos.findIndex(t => t.checked), v, m2.value / 100);
  const txt = `Hola, ${n ? `soy ${n} y ` : ''}quiero cotizar ${f.get('tipo')} de aproximadamente ${sup}${c ? ` en ${c}` : ''}.`;
  $('#msg').textContent = txt; $('#send').href = `https://wa.me/522222060341?text=${encodeURIComponent(txt)}`;
}
q.addEventListener('input', compose); q.addEventListener('submit', e => { e.preventDefault(); $('#send').click(); }); compose();
