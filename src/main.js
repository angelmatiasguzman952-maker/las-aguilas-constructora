import { $, $$, gsap, ScrollTrigger, still, phone, fino, modesto, clamp, ir, lenis } from './base.js';
import { carga, portada } from './portada.js';
import { proyectos } from './proyectos.js';
import { cotizador, WA } from './cotizador.js';
import { opiniones, correoLive } from './datos.js';
const raiz = document.documentElement, hoy = new Date().getFullYear(), anios = hoy - 2009;
raiz.classList.add('js');

/* ---------- datos que dependen de la fecha ---------- */
$$('[data-anios]').forEach(e => { e.textContent = anios; if (e.dataset.n) e.dataset.n = anios; });
$$('.anio-hoy').forEach(e => { e.textContent = hoy; e.setAttribute?.('datetime', hoy); });

/* ---------- titulares por palabras (la mascara las sube una a una) ---------- */
$$('[data-w]').forEach(h => {
  const w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), n = []; while (w.nextNode()) n.push(w.currentNode); let i = 0;
  n.forEach(t => { if (t.parentElement.tagName === 'EM') return; const f = document.createDocumentFragment(); t.data.split(/(\s+)/).forEach(s => { if (!s.trim()) { f.append(s); return; } const a = document.createElement('span'), b = document.createElement('span'); a.className = 'w'; b.textContent = s; b.style.setProperty('--i', i++); a.append(b); f.append(a); }); t.replaceWith(f); });
});

/* ---------- entradas al aparecer y cifras que cuentan ---------- */
const io = new IntersectionObserver(es => {
  let k = 0; es.forEach(e => {
    if (!e.isIntersecting) return; const el = e.target; el.style.setProperty('--d', `${(k++ % 4) * .08}s`); el.classList.add('in'); io.unobserve(el);
    const n = $('[data-n]', el); if (n && !still) cuenta(n);
  });
}, { threshold: .15, rootMargin: '0px 0px -6% 0px' });
$$('[data-r],[data-w],[data-img]').forEach(e => io.observe(e));
function cuenta(el) { const fin = +el.dataset.n, o = { x: 0 }; gsap.to(o, { x: fin, duration: fin > 1000 ? 2.4 : 1.8, ease: 'expo.out', onUpdate: () => { el.textContent = Math.round(o.x).toLocaleString('es-MX'); } }); }

/* ---------- encabezado: transparente sobre la portada, solido despues; seccion activa ---------- */
const top = $('#top'), hero = $('.hero'), enlacesNav = $$('.nav ul a');
const solido = () => top.classList.toggle('solid', scrollY > Math.max(hero.offsetHeight - innerHeight, innerHeight * .75) - 40);
addEventListener('scroll', solido, { passive: true }); solido();
const marca = id => enlacesNav.forEach(a => a.setAttribute('aria-current', a.hash === `#${id}`));
// cada seccion manda desde que su borde superior cruza la mitad de la pantalla; las intermedias heredan la anterior
const zonas = { inicio: 'inicio', nosotros: 'nosotros', identidad: 'nosotros', servicios: 'servicios', proceso: 'servicios', proyectos: 'proyectos', experiencia: 'experiencia', maquinaria: 'experiencia', equipo: 'experiencia', cotizar: 'experiencia', contacto: 'contacto' };
Object.entries(zonas).forEach(([id, z]) => { const el = $(`#${id}`); if (el) ScrollTrigger.create({ trigger: el, start: 'top 50%', end: 'bottom 50%', onToggle: s => s.isActive && marca(z) }); });
marca('inicio');

/* ---------- menu de telefono: pantalla completa, cierra con boton, Escape o al elegir ---------- */
const bur = $('.burger'), nav = $('#nav');
enlacesNav.forEach((a, i) => a.style.setProperty('--i', i));
const menu = o => {
  nav.classList.toggle('open', o); top.classList.toggle('menu', o); document.body.classList.toggle('lock', o); lenis?.[o ? 'stop' : 'start']();
  bur.setAttribute('aria-expanded', o); bur.setAttribute('aria-label', o ? 'Cerrar menú' : 'Abrir menú');
  if (o) enlacesNav[0].focus({ preventScroll: true });
};
bur.onclick = () => menu(!nav.classList.contains('open'));
nav.addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
addEventListener('keydown', e => {
  if (!nav.classList.contains('open')) return;
  if (e.key === 'Escape') { menu(false); bur.focus(); }
  if (e.key === 'Tab') { const f = [bur, ...$$('a', nav)], i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
});
phone.addEventListener('change', () => menu(false));

/* Lo que esta debajo de la portada se prepara cuando el navegador queda libre: la primera pantalla no espera. */
function resto() {
/* ---------- del plano a la obra: la hoja se levanta y deja ver la cimentacion ---------- */
const po = $('.po-fotos');
if (po && !still) {
  const plano = $('.po-plano'), regla = $('.po-regla'), obra = $('.po-obra');
  ScrollTrigger.create({
    trigger: po, start: 'top 75%', end: 'bottom 35%', scrub: true,
    onUpdate: s => { const p = clamp((s.progress - .12) / .7); plano.style.setProperty('--c', `${p * 100}%`); regla.style.setProperty('--c', `${p * 100}%`); regla.style.setProperty('--o', p > 0 && p < 1 ? 1 : 0); obra.style.setProperty('--s', 1.08 - s.progress * .08); }
  });
}

/* ---------- trayectoria: una marca por ano, de 2009 a hoy ---------- */
const reg = $('.linea-reg');
if (reg) {
  const desde = 2009, n = hoy - desde;
  for (let a = desde; a <= hoy; a++) { const s = document.createElement('span'); s.textContent = a; s.style.left = `${(a - desde) / n * 100}%`; if (a === desde || a === hoy || a % 5 === 0) s.className = 'mayor'; reg.append(s); }
  const barra = document.createElement('i'); reg.append(barra);
  if (!still) { barra.style.setProperty('--p', 0); ScrollTrigger.create({ trigger: reg, start: 'top 85%', end: 'top 35%', scrub: true, onUpdate: s => barra.style.setProperty('--p', s.progress) }); }
}

/* ---------- servicios: pestanas accesibles (flechas, Inicio, Fin) ---------- */
const tabs = $$('.serv-tabs [role=tab]'), panels = $$('.sp');
$$('.sp-list').forEach(l => $$('li', l).forEach((li, i) => li.style.setProperty('--i', i)));
const elige = (i, foco) => {
  tabs.forEach((t, n) => { t.setAttribute('aria-selected', n === i); t.tabIndex = n === i ? 0 : -1; });
  panels.forEach((p, n) => { p.hidden = n !== i; p.classList.toggle('on', n === i); });
  if (foco) tabs[i].focus(); tabs[i].scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: still ? 'auto' : 'smooth' });
};
tabs.forEach((t, i) => { t.onclick = () => elige(i); t.onkeydown = e => { const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (k) { e.preventDefault(); elige((i + k + tabs.length) % tabs.length, true); } if (e.key === 'Home') { e.preventDefault(); elige(0, true); } if (e.key === 'End') { e.preventDefault(); elige(tabs.length - 1, true); } }; });

/* ---------- proceso: la etapa que cruza el centro cambia el marco (dibujo -> obra) ---------- */
const etapas = $$('.proc-et li'), capas = $$('.pm-capa'), pmRegla = $('.pm-regla'), pmN = $('.pm-n'), pmT = $('.pm-t'), pmPie = $('.pm-pie'), cota = $('.pm-cota path');
let etapa = 0;
const pon = i => {
  if (i === etapa) return; const sube = i > etapa; etapas.forEach((e, n) => e.classList.toggle('on', n === i));
  capas.forEach((c, n) => { c.classList.remove('antes'); c.classList.toggle('on', n === i); if (n === etapa && sube) c.classList.add('antes'); if (!sube && n < i) c.classList.add('antes'); });
  if (sube && !still) { pmRegla.classList.remove('va'); void pmRegla.offsetWidth; pmRegla.classList.add('va'); }
  etapa = i; pmN.textContent = String(i + 1).padStart(2, '0'); pmT.textContent = $('h3', etapas[i]).textContent; pmPie.textContent = etapas[i].dataset.pie || '';
};
{
  const sec = $('.proc'), bp = $('.proc-pausa'); let visto = false, encima = false, parado = still, t = 0;
  const pintaPausa = () => { bp.setAttribute('aria-pressed', parado); bp.textContent = parado ? 'Reanudar' : 'Pausar'; };
  new IntersectionObserver(e => { visto = e[0].isIntersecting; }, { threshold: .25 }).observe(sec);
  etapas.forEach((e, i) => { e.tabIndex = 0; const elegir = () => { pon(i); t = 0; }; e.addEventListener('click', elegir); e.addEventListener('focus', elegir); e.addEventListener('keydown', k => { if (k.key === 'Enter') elegir(); }); });
  $('.proc-et').addEventListener('pointerenter', () => { encima = true; }); $('.proc-et').addEventListener('pointerleave', () => { encima = false; });
  bp.onclick = () => { parado = !parado; pintaPausa(); }; pintaPausa();
  gsap.ticker.add((_, d) => { if (!visto || parado || encima) return; t += d; if (t > 3600) { t = 0; pon((etapa + 1) % etapas.length); } });
}
if (cota && !still) { cota.style.setProperty('--d', 1); ScrollTrigger.create({ trigger: '.proc', start: 'top 60%', once: true, onEnter: () => cota.style.setProperty('--d', 0) }); }

/* ---------- maquinaria: carrusel continuo. Se pausa con el cursor, el foco, el boton o al arrastrar; con movimiento reducido no corre ---------- */
const track = $('.maq-track'), rail = $('.maq-rail'), pausa = $('.maq-pausa');
{
  const orig = $$('li', track), copia = () => orig.map(li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); $$('img', c).forEach(i => { i.alt = ''; }); return c; });
  track.append(...copia(), ...copia()); // tres vueltas: nunca se ve el final del carril
  let x = 0, ancho = 0, visto = false, encima = false, foco = false, parado = still, arrastre = null;
  const mide = () => { ancho = orig.reduce((w, li) => w + li.getBoundingClientRect().width, 0) + orig.length * (parseFloat(getComputedStyle(track).columnGap) || 0); };
  const pon = () => { pausa.setAttribute('aria-pressed', parado); pausa.textContent = parado ? 'Reanudar carrusel' : 'Pausar carrusel'; };
  const ajusta = () => { if (ancho) { x %= ancho; if (x > 0) x -= ancho; } track.style.transform = `translate3d(${x}px,0,0)`; };
  new IntersectionObserver(e => { visto = e[0].isIntersecting; }).observe(rail);
  new ResizeObserver(mide).observe(track); addEventListener('load', mide);
  rail.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') encima = true; });
  rail.addEventListener('pointerleave', () => { encima = false; });
  rail.addEventListener('focusin', () => { foco = true; }); rail.addEventListener('focusout', () => { foco = false; });
  rail.addEventListener('pointerdown', e => { arrastre = { x0: e.clientX, x }; rail.classList.add('arrastra'); rail.setPointerCapture(e.pointerId); });
  rail.addEventListener('pointermove', e => { if (!arrastre) return; x = arrastre.x + e.clientX - arrastre.x0; ajusta(); });
  const suelta = () => { arrastre = null; rail.classList.remove('arrastra'); };
  rail.addEventListener('pointerup', suelta); rail.addEventListener('pointercancel', suelta);
  rail.addEventListener('keydown', e => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (d) { e.preventDefault(); x += d * (orig[0].offsetWidth + 20); ajusta(); } });
  pausa.onclick = () => { parado = !parado; pon(); }; pon();
  gsap.ticker.add((t, d) => { if (!visto || parado || encima || foco || arrastre || document.hidden) return; x -= Math.min(d, 50) * .055; ajusta(); });
}

/* ---------- servicios: las fotos de las otras pestanas se piden de antemano, para no ver huecos al cambiar ---------- */
setTimeout(() => $$('.sp[hidden] img').forEach(i => { i.loading = 'eager'; }), 2500);

/* ---------- identidad: el aguila 3D se descarga solo cuando la seccion se acerca y el equipo puede ---------- */
const tres = !modesto && 'WebGL2RenderingContext' in window; // con movimiento reducido se ve armada y quieta
raiz.classList.toggle('tres', tres);
if (tres) {
  const sec = $('.eagle');
  new IntersectionObserver(async (e, obs) => {
    if (!e[0].isIntersecting) return; obs.disconnect();
    try {
      const m = await import('./escenas.js'); if (!m.start()) throw 0; await m.aguila(); ScrollTrigger.refresh();
      gsap.ticker.add((t, d) => m.render(t, Math.min(.05, (d || 16) / 1000)));
      enlacesNav.find(a => a.hash === '#nosotros')?.addEventListener('click', () => m.arma());
    } catch { raiz.classList.remove('tres'); ScrollTrigger.refresh(); }
  }, { rootMargin: '150% 0px' }).observe(sec);
}

/* ---------- formulario de contacto: arma un correo o un WhatsApp, no envia nada por su cuenta ---------- */
const msj = $('#msj');
msj?.addEventListener('submit', e => {
  e.preventDefault(); const via = e.submitter?.value || 'correo', d = Object.fromEntries(new FormData(msj)), err = {};
  if ((d.nombre || '').trim().length < 2) err.nombre = 'Escribe tu nombre.';
  const c = (d.contacto || '').trim(); if (!(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c) || c.replace(/\D/g, '').length >= 10)) err.contacto = 'Escribe un teléfono de 10 dígitos o un correo válido.';
  if ((d.texto || '').trim().length < 10) err.texto = 'Escribe tu mensaje (al menos 10 caracteres).';
  ['nombre', 'contacto', 'texto'].forEach(k => { $(`#em-${k}`).textContent = err[k] || ''; msj.elements[k].toggleAttribute('aria-invalid', !!err[k]); });
  const primero = Object.keys(err)[0]; if (primero) { msj.elements[primero].focus(); return; }
  const cuerpo = `Hola, soy ${d.nombre.trim()}.\n\n${d.texto.trim()}\n\nContacto: ${c}`;
  const url = via === 'wa' ? `https://wa.me/${WA[0]}?text=${encodeURIComponent(cuerpo)}` : `mailto:direccion@constructoralasaguilas.com?subject=${encodeURIComponent(`Mensaje desde el sitio · ${d.nombre.trim()}`)}&body=${encodeURIComponent(cuerpo)}`;
  via === 'wa' ? open(url, '_blank', 'noopener') : (location.href = url);
  $('#msj-estado').textContent = via === 'wa' ? 'Abrimos WhatsApp con tu mensaje. Para que llegue, presiona Enviar en WhatsApp.' : 'Abrimos tu aplicación de correo con el mensaje listo. Para que llegue, envíalo desde ahí.';
});

/* ---------- aviso de privacidad ---------- */
const aviso = $('#aviso');
document.addEventListener('click', e => { if (e.target.closest('[data-aviso]')) { e.preventDefault(); aviso.showModal(); } });
aviso.addEventListener('click', e => { if (e.target === aviso || e.target.closest('[data-cierra]')) aviso.close(); });

/* ---------- datos que esperan confirmacion del cliente (src/datos.js) ---------- */
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; e.textContent = s; return e; };
if (opiniones.length) { const s = $('#opiniones'); s.hidden = false; $('ul', s).append(...opiniones.map(o => { const li = document.createElement('li'); li.append(el('blockquote', '', o.texto), el('h3', '', o.nombre), el('p', '', o.perfil)); return li; })); }
if (correoLive) { const p = document.createElement('p'), a = el('a', '', correoLive); a.href = `mailto:${correoLive}`; p.append(a); $('#correos').append(p); }

/* ---------- botones: leve atraccion al cursor ---------- */
if (fino && !still) $$('.btn').forEach(b => { b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.translate = `${(e.clientX - r.left - r.width / 2) * .12}px ${(e.clientY - r.top - r.height / 2) * .18}px`; }); b.addEventListener('pointerleave', () => { b.style.translate = ''; }); });

proyectos(); cotizador(); ScrollTrigger.refresh();
}

/* ---------- el equipo pide menos movimiento: se respeta, y el visitante puede activarlo ---------- */
const ab = $('.anima-btn');
if (still && matchMedia('(prefers-reduced-motion: reduce)').matches) { ab.hidden = false; ab.onclick = () => { try { localStorage.setItem('anima', '1'); } catch { } location.reload(); }; }

/* ---------- arranque ---------- */
portada();
const libre = window.requestIdleCallback || (f => setTimeout(f, 200));
libre(resto, { timeout: 1800 });
carga().then(() => { ScrollTrigger.refresh(); if (location.hash && $(location.hash)) ir(location.hash); });
addEventListener('load', () => ScrollTrigger.refresh());
document.fonts?.ready.then(() => ScrollTrigger.refresh());
