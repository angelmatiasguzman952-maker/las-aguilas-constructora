// Arma index.html desde src/index.html: cambia cada <!--foto:NN|sizes|clase|eager--> por su <img> con srcset,
// medidas y texto alternativo tomados de src/catalogo.json (una sola fuente para las 68 fotos).
import { readFileSync, writeFileSync } from 'node:fs';
const cat = JSON.parse(readFileSync('src/catalogo.json', 'utf8')), por = new Map(cat.map(c => [c.n, c]));
export const ruta = (c, a) => `assets/images/${c.carpeta}/${c.archivo}-${a}.webp`;
export function img(n, sizes = '100vw', clase = '', eager = false) {
  const c = por.get(+n); if (!c) throw new Error(`foto ${n} no existe`);
  if (c.origen !== 'obra' && +n !== 36) throw new Error(`foto ${n} es ${c.origen}: no va en la pagina`);
  const w8 = Math.min(800, c.w), w16 = Math.min(1600, c.w), h = Math.round(c.h * w16 / c.w);
  return `<img src="${ruta(c, 1600)}" srcset="${ruta(c, 800)} ${w8}w, ${ruta(c, 1600)} ${w16}w" sizes="${sizes}" width="${w16}" height="${h}" alt="${c.alt}"${clase ? ` class="${clase}"` : ''}${eager ? '' : ' loading="lazy"'} decoding="async">`;
}
const src = readFileSync('src/index.html', 'utf8');
let out = src.replace(/<!--foto:([^>]*?)-->/g, (_, a) => { const [n, s, k, e] = a.split('|'); return img(n, s || undefined, k, e === 'eager'); });
// el trozo compartido (GSAP, Lenis) se pide junto con app.js; el del aguila 3D no, se descarga solo si hace falta
const meta = JSON.parse(readFileSync('dist/meta.json', 'utf8')).outputs, app = meta['dist/app.js'];
const trozos = app.imports.filter(i => i.kind === 'import-statement').map(i => '<link rel="modulepreload" href="' + i.path + '">').join('\n');
out = out.replace('<!--precarga-->', trozos);
if (/<!--foto:/.test(out)) throw new Error('quedo una foto sin cambiar');
writeFileSync('index.html', out);
console.log('index.html listo,', (out.match(/<img /g) || []).length, 'imagenes');
