import { $, $$, ir, lerp } from './base.js';

/* Cotizador por etapas. Nada se envia solo: arma un mensaje para WhatsApp y el visitante decide mandarlo.
   No calcula precios. Los datos viven en sessionStorage mientras la pestana esta abierta. */
export const WA = ['522222060341', '522211913755'];
const TIPOS = { nave: 'Nave industrial', local: 'Local comercial', vivienda: 'Vivienda', infra: 'Infraestructura', remo: 'Remodelación', otro: 'Otro' };
const ORDEN = Object.keys(TIPOS), PROP = [1.8, 1.5, 1.2, 6, 1.4, 1.5], CLAVE = 'cotizacion';
const f = $('#cot'), pasos = $$('.paso', f), barras = $$('.cot-prog li', f), sig = $('#cot-sig'), atras = $('#cot-atras');
const m2 = $('#m2'), m2r = $('#m2r'), fotos = $$('.cf');
let paso = 0;
const v = n => (f.elements[n]?.value ?? '').trim();
const radio = n => f.querySelector(`[name=${n}]:checked`)?.value || '';
const fmt = n => Math.round(n).toLocaleString('es-MX');
const deRango = x => { const raw = 10 * Math.pow(200000, x / 100), st = raw < 200 ? 10 : raw < 2000 ? 50 : raw < 20000 ? 500 : 5000; return Math.round(raw / st) * st; };
const aRango = m => 100 * Math.log(Math.max(10, m) / 10) / Math.log(200000);
export const soloDigitos = t => t.replace(/\D/g, '').replace(/^52(?=\d{10}$)/, '');

/** Reglas de cada paso. Devuelve [campo, mensaje] por cada error. */
export function revisa(p, get) {
  const e = [];
  if (p === 0 && !get.radio('tipo')) e.push(['tipo', 'Elige el tipo de proyecto.']);
  if (p === 1) {
    const s = +get.v('m2'); if (!s) e.push(['m2', 'Escribe la superficie aproximada en metros cuadrados.']); else if (s < 10 || s > 2e6) e.push(['m2', 'La superficie debe estar entre 10 y 2,000,000 m².']);
    if (get.v('ciudad').length < 3) e.push(['ciudad', 'Escribe la ciudad y el estado de la obra.']);
    if (!get.v('estado')) e.push(['estado', 'Elige en qué estado está el proyecto.']);
  }
  if (p === 2) {
    if (!get.v('inicio')) e.push(['inicio', 'Elige cuándo te gustaría empezar.']);
    if (get.v('desc').length < 15) e.push(['desc', 'Cuéntanos un poco más del proyecto (al menos 15 caracteres).']);
  }
  if (p === 3) {
    if (get.v('nombre').length < 2) e.push(['nombre', 'Escribe tu nombre.']);
    if (soloDigitos(get.v('tel')).length !== 10) e.push(['tel', 'Escribe un teléfono de 10 dígitos, por ejemplo 222 206 0341.']);
    if (!get.radio('medio')) e.push(['medio', 'Elige cómo prefieres que te contactemos.']);
    if (get.radio('medio') === 'Correo' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(get.v('correo'))) e.push(['correo', 'Escribe un correo válido para contactarte.']);
  }
  if (p === 4 && !get.checked('acepto')) e.push(['acepto', 'Para continuar, acepta el uso de tus datos para responder la solicitud.']);
  return e;
}
const get = { v, radio, checked: n => f.elements[n]?.checked };

function muestraErrores(p) {
  $$('.err', pasos[p]).forEach(x => { x.textContent = ''; }); $$('[aria-invalid]', pasos[p]).forEach(x => x.removeAttribute('aria-invalid'));
  const e = revisa(p, get);
  e.forEach(([n, msg]) => { $(`#e-${n}`).textContent = msg; const el = f.elements[n]; (el instanceof RadioNodeList ? [...el] : [el]).forEach(x => x?.setAttribute('aria-invalid', 'true')); });
  if (e.length) { const el = f.elements[e[0][0]]; (el instanceof RadioNodeList ? el[0] : el)?.focus(); }
  return !e.length;
}

export function mensaje(d) {
  const l = ['Hola, Las Águilas Constructora. Quiero solicitar una cotización.', '',
    `*Tipo de proyecto:* ${TIPOS[d.tipo] || ''}`, `*Superficie aproximada:* ${fmt(d.m2)} m²`, `*Ubicación:* ${d.ciudad}`];
  if (d.terreno) l.push(`*Tipo de terreno:* ${d.terreno}`);
  l.push(`*Estado actual:* ${d.estado}`, `*Inicio estimado:* ${d.inicio}`);
  if (d.presupuesto) l.push(`*Presupuesto aproximado:* ${d.presupuesto}`);
  l.push(`*Descripción:* ${d.desc}`, '', `*Nombre:* ${d.nombre}`);
  if (d.empresa) l.push(`*Empresa:* ${d.empresa}`);
  l.push(`*Teléfono:* ${d.tel}`);
  if (d.correo && d.medio === 'Correo') l.push(`*Correo:* ${d.correo}`);
  l.push(`*Prefiero que me contacten por:* ${d.medio}`);
  return l.join('\n');
}
const datos = () => ({ tipo: radio('tipo'), m2: +v('m2'), ciudad: v('ciudad'), terreno: v('terreno'), estado: v('estado'), inicio: v('inicio'), presupuesto: v('presupuesto'), desc: v('desc'), nombre: v('nombre'), empresa: v('empresa'), tel: v('tel'), correo: v('correo'), medio: radio('medio') });

function ve(p, enfoca = true) {
  paso = p; pasos.forEach((x, i) => { x.hidden = i !== p; x.classList.toggle('on', i === p); });
  barras.forEach((b, i) => { b.className = i < p ? 'hecho' : i === p ? 'ahora' : ''; });
  $('#cot-paso').textContent = `Paso ${p + 1} de 5 · ${pasos[p].dataset.t}`;
  atras.hidden = p === 0; sig.hidden = p === 4;
  if (p === 4) resumen();
  if (enfoca) { const top = $('#cot-paso'); if (top.getBoundingClientRect().top < 0) ir(f); pasos[p].querySelector('legend')?.setAttribute('tabindex', '-1'); pasos[p].querySelector('legend')?.focus({ preventScroll: true }); }
  guarda();
}
function resumen() {
  const d = datos(), fila = (t, x, p) => x ? `<div><dt>${t}</dt><dd>${esc(x)}</dd><button type="button" data-ir="${p}" aria-label="Editar ${t.toLowerCase()}">Editar</button></div>` : '';
  $('#resumen').innerHTML = fila('Tipo de proyecto', TIPOS[d.tipo], 0) + fila('Superficie', `${fmt(d.m2)} m²`, 1) + fila('Ubicación', d.ciudad, 1) + fila('Terreno', d.terreno, 1) + fila('Estado actual', d.estado, 1) + fila('Inicio estimado', d.inicio, 2) + fila('Presupuesto', d.presupuesto, 2) + fila('Descripción', d.desc, 2) + fila('Nombre', d.nombre, 3) + fila('Empresa', d.empresa, 3) + fila('Teléfono', d.tel, 3) + fila('Correo', d.medio === 'Correo' ? d.correo : '', 3) + fila('Contacto preferido', d.medio, 3);
  enlaces();
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function enlaces() { const t = encodeURIComponent(mensaje(datos())); $('#cot-wa').href = `https://wa.me/${WA[0]}?text=${t}`; $('#cot-wa2').href = `https://wa.me/${WA[1]}?text=${t}`; }

/* Planta a escala junto a algo conocido: un auto, un trailer o una cancha de futbol */
function maqueta() {
  const tipo = Math.max(0, ORDEN.indexOf(radio('tipo'))), m = clampM(+m2.value || deRango(+m2r.value)), talla = +m2r.value / 100;
  fotos.forEach((x, i) => x.classList.toggle('on', i === tipo));
  const ancho = Math.sqrt(m / PROP[tipo]), largo = ancho * PROP[tipo], r = m < 600 ? 0 : m < 10000 || tipo === 3 ? 1 : 2;
  const ref = $$('#escala [data-largo]')[r], lleno = lerp(.42, 1, Math.min(1, talla * 1.4));
  const L = Math.max(largo, +ref.dataset.largo), A = Math.max(ancho, +ref.dataset.ancho), e = Math.min(392 * lleno / L, 112 * lleno / A), w = largo * e, h = ancho * e, hu = $('#huella');
  hu.setAttribute('width', w); hu.setAttribute('height', h); hu.setAttribute('x', 200 - w / 2); hu.setAttribute('y', 60 - h / 2);
  $$('#escala [data-largo]').forEach((g, n) => { g.style.display = n === r ? '' : 'none'; if (n === r) g.setAttribute('transform', `translate(${200 - g.dataset.largo * e / 2} ${60 - g.dataset.ancho * e / 2}) scale(${e})`); });
  $('#escala-t').textContent = `Unos ${fmt(largo)} × ${fmt(ancho)} m en planta, junto a ${['un auto', 'un tráiler', 'una cancha de futbol'][r]} a la misma escala.`;
}
const clampM = m => Math.min(2e6, Math.max(10, m));

function guarda() { try { sessionStorage.setItem(CLAVE, JSON.stringify({ ...datos(), paso })); } catch { } }
function recupera() {
  let d; try { d = JSON.parse(sessionStorage.getItem(CLAVE)); } catch { } if (!d) return 0;
  ['m2', 'ciudad', 'terreno', 'estado', 'inicio', 'presupuesto', 'desc', 'nombre', 'empresa', 'tel', 'correo'].forEach(n => { if (d[n] != null && f.elements[n]) f.elements[n].value = d[n]; });
  ['tipo', 'medio'].forEach(n => { const r = f.querySelector(`[name=${n}][value="${d[n]}"]`); if (r) r.checked = true; });
  if (d.m2) m2r.value = aRango(d.m2);
  return Math.min(+d.paso || 0, 3); // el consentimiento se vuelve a pedir
}
const correoVisible = () => { $('.campo-correo').hidden = radio('medio') !== 'Correo'; };

export function cotizador() {
  if (!f) return;
  const desde = recupera(); if (!m2.value) m2.value = deRango(+m2r.value);
  m2r.addEventListener('input', () => { m2.value = deRango(+m2r.value); maqueta(); });
  m2.addEventListener('input', () => { const n = +m2.value; if (n) m2r.value = aRango(n); maqueta(); });
  f.addEventListener('change', e => { if (e.target.name === 'tipo' || e.target.name === 'm2') maqueta(); if (e.target.name === 'medio') correoVisible(); if (e.target.name === 'acepto') { if (e.target.checked) $('#e-acepto').textContent = ''; } guarda(); });
  f.addEventListener('input', guarda);
  f.addEventListener('submit', e => e.preventDefault());
  // Enter en un campo de texto avanza en lugar de enviar
  f.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input:not([type=checkbox]):not([type=radio])')) { e.preventDefault(); sig.click(); } });
  sig.onclick = () => { if (muestraErrores(paso)) ve(paso + 1); };
  atras.onclick = () => ve(paso - 1);
  $('#resumen').addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (b) ve(+b.dataset.ir); });
  const abre = a => e => {
    if (!muestraErrores(4)) { e.preventDefault(); return; }
    enlaces();
    $('#cot-estado').textContent = 'Abrimos WhatsApp con tu solicitud escrita. Para que llegue a la oficina, presiona Enviar en WhatsApp. Si no se abrió, usa «Copiar mensaje» y pégalo en un chat con el 222 206 0341.';
  };
  $('#cot-wa').addEventListener('click', abre($('#cot-wa'))); $('#cot-wa2').addEventListener('click', abre($('#cot-wa2')));
  $('#cot-copia').onclick = async () => {
    try { await navigator.clipboard.writeText(mensaje(datos())); $('#cot-estado').textContent = 'Mensaje copiado. Pégalo en WhatsApp o en un correo a direccion@constructoralasaguilas.com.'; }
    catch { $('#cot-estado').textContent = 'No se pudo copiar automáticamente. Selecciona el resumen y cópialo a mano.'; }
  };
  $('#cot-borra').onclick = () => { try { sessionStorage.removeItem(CLAVE); } catch { } f.reset(); m2r.value = 46; m2.value = deRango(46); $('#cot-estado').textContent = ''; $$('.err', f).forEach(x => { x.textContent = ''; }); correoVisible(); maqueta(); ve(0); };
  // enlaces «Cotizar …» de servicios y fichas: preseleccionan el tipo
  document.addEventListener('click', e => { const a = e.target.closest('a[data-tipo]'); if (!a) return; const r = f.querySelector(`[name=tipo][value="${a.dataset.tipo}"]`); if (r) { r.checked = true; maqueta(); if (paso === 0) ve(1, false); guarda(); } });
  correoVisible(); maqueta(); ve(desde, false);
}
