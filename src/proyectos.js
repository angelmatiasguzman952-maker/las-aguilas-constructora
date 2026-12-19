import { $, $$, still } from './base.js';
import cat from './catalogo.json';

/* Portafolio. Cada ficha es una fotografia de obra con lo que muestra; no se agrupan fotos como una misma obra
   ni se ponen nombres, clientes, fechas o estados que el cliente no ha confirmado. */
const porN = new Map(cat.map(c => [c.n, c]));
const CAT = { industrial: 'Industrial', comercial: 'Comercial', residencial: 'Residencial', infraestructura: 'Infraestructura', remodelacion: 'Remodelación', civil: 'Cimentación y estructura' };
const TIPO = { industrial: 'nave', comercial: 'local', residencial: 'vivienda', infraestructura: 'infra', remodelacion: 'remo', civil: 'otro' };
// [foto, categoria, titulo, intervencion, descripcion]. foto: numero del catalogo o [archivo de img/, ancho, alto, alt]
const P = [
  [['nave.webp', 1280, 960, 'Exterior de una nave industrial blanca y gris con trabajadores al frente'], 'industrial', 'Nave industrial', 'Construcción de nave', 'Fachada y patio de maniobras de una nave industrial con muros prefabricados y cubierta metálica.'],
  [6, 'civil', 'Cimentación vista desde el aire', 'Cimentación', 'Cimbras de madera, bomba de concreto y camiones mezcladores durante el colado de una cimentación.', '82% 50%'],
  [['banco.webp', 1280, 960, 'Fachada de una sucursal bancaria'], 'comercial', 'Sucursal bancaria', 'Construcción comercial', 'Fachada de vidrio y aluminio de una sucursal bancaria terminada.'],
  [['nave-estructura.webp', 1280, 960, 'Interior de una nave con columnas y techo de estructura metálica en proceso'], 'industrial', 'Estructura de nave', 'Estructura metálica y cubierta', 'Columnas, armaduras y cubierta de una nave industrial durante su montaje.'],
  [['pavimento.webp', 1280, 960, 'Compactadora sobre asfalto nuevo frente a un edificio'], 'infraestructura', 'Pavimentación', 'Carpeta asfáltica', 'Compactación de asfalto nuevo en la vialidad de acceso a un edificio.'],
  [65, 'residencial', 'Vivienda de dos niveles', 'Casa habitación', 'Fachada con balcón, jardín al frente y cochera cubierta.'],
  [['remodelacion.webp', 1280, 960, 'Local en remodelación con andamio y plafón abierto'], 'remodelacion', 'Local en remodelación', 'Adecuación de interiores', 'Andamio, plafón abierto e instalaciones durante la adecuación de un local.'],
  [['interior.webp', 1280, 960, 'Interior de oficinas con piso pulido y canceles de vidrio'], 'comercial', 'Área de atención', 'Interiores', 'Piso pulido, plafón con luminarias y canceles de vidrio en un área de atención al público.'],
  [['zanja.webp', 1280, 720, 'Retroexcavadora y cuadrilla colocando tubería de drenaje en una calle'], 'infraestructura', 'Drenaje en vía pública', 'Drenaje sanitario', 'Excavación de zanja y colocación de tubería con retroexcavadora y cuadrilla.'],
  [60, 'industrial', 'Piso industrial', 'Colado de piso', 'Distribución de concreto premezclado al interior de una nave.'],
  [42, 'civil', 'Zapata aislada', 'Cimentación', 'Parrilla de acero y arranque de columna dentro de la excavación, con cimbra perimetral.'],
  [['pasillo.webp', 1280, 1707, 'Pasillo con locales y cubierta metálica traslúcida'], 'comercial', 'Pasillo comercial', 'Construcción comercial', 'Pasillo con locales a los lados y cubierta metálica traslúcida.'],
  [['carpeta.webp', 1280, 996, 'Cuadrilla tendiendo carpeta asfáltica en una carretera'], 'infraestructura', 'Carpeta asfáltica', 'Pavimentación', 'Tendido de carpeta asfáltica con extendedora y cuadrilla en una carretera.'],
  [10, 'remodelacion', 'Divisiones interiores', 'Tablaroca', 'Perfiles metálicos para muros divisorios de tablaroca.'],
  [57, 'civil', 'Ejecución de losa', 'Colado de losa', 'Cuadrilla colocando y extendiendo concreto sobre el acero de refuerzo.'],
  [66, 'comercial', 'Espacio de atención', 'Interiores', 'Plafón modular, iluminación empotrada y divisiones de vidrio.'],
  [['puente.webp', 1280, 583, 'Puente vehicular visto desde abajo'], 'infraestructura', 'Puente vehicular', 'Infraestructura vial', 'Estructura de un puente vehicular vista desde el nivel de calle.'],
  [68, 'industrial', 'Trabajos en altura', 'Instalaciones', 'Personal sobre andamios al interior de una instalación industrial.'],
  [['pisos.webp', 1280, 960, 'Trabajador colocando piso de gran formato'], 'remodelacion', 'Colocación de pisos', 'Pisos', 'Colocación de piezas de piso de gran formato en un local.'],
  [44, 'civil', 'Armado de pilas', 'Cimentación profunda', 'Jaulas de acero para pilas de cimentación preparadas en el área de obra.'],
  [37, 'infraestructura', 'Rehabilitación vial', 'Fresado y repavimentación', 'Fresado de carpeta asfáltica con carga directa a camión de volteo.'],
  [62, 'industrial', 'Muros de edificación industrial', 'Muros y aplanados', 'Muros aplanados con vanos, junto a una edificación industrial.'],
  [['cajas.webp', 1280, 1280, 'Área de cajas con ventanillas numeradas'], 'comercial', 'Área de cajas', 'Interiores', 'Ventanillas numeradas, mobiliario fijo e iluminación de un área de cajas.'],
  [14, 'civil', 'Cimentación desde arriba', 'Cimentación', 'Vista cenital de zapatas, contratrabes y cimbras.'],
  [64, 'remodelacion', 'Acabados interiores', 'Pisos y carpintería', 'Pasillo con piso modular y puertas de madera.'],
  [['terraceria.webp', 1280, 614, 'Motoniveladora en un camino de terracería'], 'infraestructura', 'Terracerías', 'Movimiento de tierras', 'Motoniveladora conformando un camino de terracería.'],
  [49, 'civil', 'Cimbra de madera', 'Cimbra y acero', 'Encofrado longitudinal de madera con acero de refuerzo.'],
  [29, 'industrial', 'Estructura metálica en taller', 'Fabricación de acero', 'Ensamble de perfiles de acero en taller antes de su montaje.'],
  [['acabado.webp', 1280, 960, 'Lavabo de mármol y muro con recubrimiento de madera'], 'remodelacion', 'Acabados de baño', 'Acabados', 'Lavabo de mármol, espejo con iluminación y recubrimiento de madera.'],
  [25, 'infraestructura', 'Carretera', 'Pavimentación', 'Carretera asfaltada con acotamiento.'],
  [41, 'civil', 'Colado de losa', 'Colado', 'Personal distribuyendo concreto bombeado sobre la losa.'],
  [61, 'remodelacion', 'Acondicionamiento de espacios', 'Adecuación', 'Área con cubierta metálica, perfilería y muros de concreto.'],
  [['pavimentadora.webp', 1280, 720, 'Extendedora de asfalto y operadores trabajando en un camino'], 'infraestructura', 'Extendido de asfalto', 'Pavimentación', 'Extendedora de asfalto con operadores en un camino.'],
  [39, 'civil', 'Refuerzo de cimentación', 'Acero de refuerzo', 'Parrilla de acero en la excavación y letrero con los datos de la obra.'],
  [30, 'infraestructura', 'Camino de terracería', 'Compactación', 'Rodillo compactador sobre un camino de terracería.'],
  [7, 'civil', 'Trabajos de cimentación', 'Cimentación', 'Cuadrilla en la cimentación con camión mezclador al fondo.'],
];
// filas de alto parejo: 8 + 4 (la de 4 manda con 4/5), 4 + 8, 6 + 6
const SPAN = [8, 4, 4, 8, 6, 6], AR = { 8: 'auto', 4: '4/5', 6: '4/3' }, LOTE = 12;
const items = P.map(([f, c, t, int, d, pos = ''], id) => {
  if (Array.isArray(f)) return { id, c, t, int, d, pos, src: `img/${f[0]}`, set: '', w: f[1], h: f[2], alt: f[3], orig: 'Fotografía de obra' };
  const k = porN.get(f), r = a => `assets/images/${k.carpeta}/${k.archivo}-${a}.webp`;
  return { id, c, t, int, d, pos, src: r(1600), set: `${r(800)} ${Math.min(800, k.w)}w, ${r(1600)} ${Math.min(1600, k.w)}w`, w: Math.min(1600, k.w), h: Math.round(k.h * Math.min(1600, k.w) / k.w), alt: k.alt, orig: 'Fotografía de obra' };
});

const grid = $('#proy-grid'), mas = $('#proy-mas'), cuenta = $('.proy-cuenta'), botones = $$('.proy-filtros button');
let filtro = 'todos', vistos = LOTE, lista = items;
const visibles = () => (filtro === 'todos' ? items : items.filter(i => i.c === filtro));
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });

function tarjeta(it, n) {
  const span = SPAN[n % SPAN.length], li = document.createElement('li');
  li.className = 'pc-li'; li.style.setProperty('--span', span); li.style.setProperty('--ar', AR[span]);
  li.innerHTML = `<button class="pc" type="button" data-id="${it.id}"><span class="pc-img"><img src="${it.src}"${it.set ? ` srcset="${it.set}" sizes="(max-width:900px) 100vw, ${Math.round(span / 12 * 100)}vw"` : ''} width="${it.w}" height="${it.h}" alt="${it.alt}"${it.pos ? ` style="object-position:${it.pos}"` : ""} loading="lazy" decoding="async"><span class="pc-mas" aria-hidden="true">↗</span></span><span class="pc-txt"><span><span class="pc-t">${it.t}</span><span class="pc-int">${it.int}</span></span><span class="pc-cat">${CAT[it.c]}</span></span></button>`;
  return li;
}
function pinta(desde = 0) {
  lista = visibles(); if (!desde) grid.replaceChildren();
  lista.slice(desde, vistos).forEach((it, k) => { const li = tarjeta(it, desde + k); grid.append(li); still ? li.classList.add('in') : io.observe(li); });
  mas.hidden = vistos >= lista.length;
  cuenta.textContent = `Mostrando ${Math.min(vistos, lista.length)} de ${lista.length} trabajos`;
}
export function proyectos() {
  botones.forEach(b => { const n = b.dataset.f === 'todos' ? items.length : items.filter(i => i.c === b.dataset.f).length; b.insertAdjacentHTML('beforeend', `<sup>${n}</sup>`); });
  botones.forEach(b => b.onclick = () => { filtro = b.dataset.f; vistos = LOTE; botones.forEach(x => x.setAttribute('aria-pressed', x === b)); pinta(); });
  mas.onclick = () => { const antes = vistos; vistos += LOTE; pinta(antes); grid.children[antes]?.querySelector('button').focus({ preventScroll: true }); };
  grid.onclick = e => { const b = e.target.closest('.pc'); if (b) abre(lista.findIndex(i => i.id === +b.dataset.id)); };
  pinta(); ficha();
}

/* Ficha y galeria: flechas, teclado y gesto para pasar; el boton lleva al cotizador con el tipo elegido. */
const dlg = $('#ficha'), media = $('.fi-media'); let idx = 0, origen = null;
function muestra(i) {
  idx = (i + lista.length) % lista.length; const it = lista[idx];
  const im = new Image(); im.src = it.src; if (it.set) { im.srcset = it.set; im.sizes = '(max-width:900px) 100vw, 70vw'; } im.alt = it.alt; im.className = 'fi-img sale'; im.decoding = 'async';
  $('.fi-img', media)?.remove(); media.prepend(im);
  $('.fi-cat', dlg).textContent = CAT[it.c]; $('.fi-titulo', dlg).textContent = it.t; $('.fi-desc', dlg).textContent = it.d;
  $('.fi-int', dlg).textContent = it.int; $('.fi-orig', dlg).textContent = it.orig;
  $('.fi-i', dlg).textContent = String(idx + 1).padStart(2, '0'); $('.fi-n', dlg).textContent = String(lista.length).padStart(2, '0');
  const rel = items.filter(x => x.c === it.c && x.id !== it.id).slice(0, 3);
  $('.fi-rel-t', dlg).hidden = !rel.length;
  $('.fi-rel', dlg).innerHTML = rel.map(r => `<li><button type="button" data-id="${r.id}" aria-label="Ver ${r.t}"><img src="${r.set ? r.set.split(' ')[0] : r.src}" alt="" loading="lazy" decoding="async"></button></li>`).join('');
  $('.fi-cta', dlg).dataset.tipo = TIPO[it.c];
}
function abre(i) { origen = document.activeElement; muestra(i); dlg.showModal(); document.body.classList.add('lock'); }
function ficha() {
  const cierra = () => dlg.close();
  dlg.addEventListener('close', () => { document.body.classList.remove('lock'); origen?.focus?.({ preventScroll: true }); });
  $('.fi-cierra', dlg).onclick = cierra; $('.fi-prev', dlg).onclick = () => muestra(idx - 1); $('.fi-next', dlg).onclick = () => muestra(idx + 1);
  dlg.addEventListener('click', e => { if (e.target === dlg) cierra(); const r = e.target.closest('.fi-rel button'); if (r) { const k = lista.findIndex(i => i.id === +r.dataset.id); if (k >= 0) muestra(k); else { filtro = 'todos'; botones.forEach(x => x.setAttribute('aria-pressed', x.dataset.f === 'todos')); vistos = Math.max(vistos, items.length); pinta(); muestra(lista.findIndex(i => i.id === +r.dataset.id)); } } });
  dlg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') muestra(idx - 1); if (e.key === 'ArrowRight') muestra(idx + 1); });
  let x0 = null; media.addEventListener('pointerdown', e => { x0 = e.clientX; }); media.addEventListener('pointerup', e => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 50) muestra(idx + (dx < 0 ? 1 : -1)); });
  $('.fi-cta', dlg).addEventListener('click', () => cierra());
}
