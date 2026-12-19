import { T, scene, compila, clamp, soft, seg, lerp, mouse, phone, still } from './nucleo.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import plumas from './plumas.json';
import { $ } from './base.js';
const onda = (t, f, a) => still ? 0 : Math.sin(t * f) * a;

/** Vetas finas de acero cepillado para el mapa de rugosidad. */
function cepillado() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#b4b4b4'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { const g = 120 + Math.random() * 135 | 0; x.fillStyle = `rgba(${g},${g},${g},.35)`; x.fillRect(Math.random() * 512 - 160, Math.random() * 512, 90 + Math.random() * 420, 1); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(.0035, .0035); t.rotation = -.5; t.anisotropy = 8; return t;
}

/** Tejido de fibra de carbono (sarga 2x2), como las tres piezas centrales del logotipo. */
function carbono() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), n = 16;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const h = (i + j) % 4 < 2, g = x.createLinearGradient(i * n, j * n, i * n + (h ? 0 : n), j * n + (h ? n : 0));
    g.addColorStop(0, '#15171a'); g.addColorStop(.5, h ? '#6b7079' : '#41454c'); g.addColorStop(1, '#15171a'); x.fillStyle = g; x.fillRect(i * n, j * n, n, n);
  }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(.022, .022); t.rotation = .55; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}

const SEGUNDOS = 5; let k = still ? 1 : 0, corre = false, inicio = 0;
/** Vuelve a armar el logo desde cero (menu «Nosotros»). Un solo reloj: nunca hay dos armados a la vez. */
export const arma = () => { if (!still) { k = 0; corre = false; inicio = 0; } };

/* El aguila del logo: se arma sola al entrar; si el visitante sigue bajando, el armado se adelanta. */
export function aguila() {
  const sec = $('.eagle'), v = scene($('[data-v=aguila]'), { fov: 30, z: 14, key: 3.2 }), root = new T.Group(); v.s.add(root);
  const ld = new SVGLoader(), veta = cepillado(), tejido = carbono();
  const acero = c => ({ color: c, metalness: 1, roughness: .34, roughnessMap: veta, envMapIntensity: 1.15 });
  const fibra = { color: '#ffffff', map: tejido, metalness: .35, roughness: .42, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: .9 };
  const MAT = [acero('#c9ced4'), acero('#8d949d'), acero('#b9c0c8'), fibra, fibra, fibra,
    { color: '#8e0710', metalness: .55, roughness: .3, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.1 },
    { color: '#d4a53f', metalness: 1, roughness: .22, roughnessMap: veta, envMapIntensity: 1.3 }];
  const desde = [[-5, 4.2, 4, 1.2, -1.4, .5], [4.8, 3.6, -5, -1, .8, 1.4], [-6.4, .4, -3, .6, 1.8, -.8], [6.2, .8, 3.4, -.7, -1.6, .6], [-4.6, -3.6, 2.6, 1.5, .7, 1], [1.2, 4.6, -7, -1.2, 1, -1.2], [5, -3.4, 1.5, .9, -1.2, -.9], [.6, -4.6, 5, -1.3, 1.3, .8]];
  const sombra = new T.MeshBasicMaterial({ color: '#2b3440', transparent: true, depthWrite: false, toneMapped: false }), silueta = new T.Group(); root.add(silueta);
  const pz = plumas.map(([, d], i) => {
    const sh = ld.parse(`<svg><path d="${d}"/></svg>`).paths[0].toShapes();
    let g = new T.ExtrudeGeometry(sh, { depth: 20, bevelThickness: 7, bevelSize: 3.2, bevelOffset: -3, bevelSegments: 4, curveSegments: 40 });
    g.translate(-455, -300, 0); g.rotateX(Math.PI); g.scale(.0092, .0092, .0092); // normales limpias sobre la pieza plana; al curvarla se corrigen con la derivada exacta, sin facetas ni manchas
    g = new TessellateModifier(.22, 9).modify(toCreasedNormals(g, .6));
    const a = g.attributes.position, nn = g.attributes.normal, nv = new T.Vector3();
    for (let n = 0; n < a.count; n++) { const x = a.getX(n) - 3.1; a.setZ(n, a.getZ(n) - x * x * .022 + [0, -.12, .05, -.08, .12, -.02, .1, .2][i]); nv.fromBufferAttribute(nn, n); nv.x += .044 * x * nv.z; nv.normalize(); nn.setXYZ(n, nv.x, nv.y, nv.z); }
    const plana = new T.ShapeGeometry(sh, 24); plana.translate(-455, -300, 0); plana.rotateX(Math.PI); plana.scale(.0092, .0092, .0092); plana.translate(0, 0, -.6); silueta.add(new T.Mesh(plana, sombra)); sombra.side = T.DoubleSide;
    g.computeBoundingBox(); const c = g.boundingBox.getCenter(new T.Vector3()); g.translate(-c.x, -c.y, -c.z);
    const m = new T.Mesh(g, new T.MeshPhysicalMaterial(MAT[i]));
    m.userData = { c, i }; root.add(m); return m;
  });
  const say = $('.eagle .say'), big = $('.eagle .lema');
  v.tick = (t, dt) => {
    const r = sec.getBoundingClientRect(), ph = phone.matches; if (k === 0 && r.top < innerHeight * .4) corre = true;
    if (!still && (r.bottom < 0 || r.top > innerHeight)) { k = 0; corre = false; inicio = 0; } // al volver, se arma de nuevo
    if (corre) { if (!inicio) inicio = performance.now(); k = Math.min(1, (performance.now() - inicio) / (SEGUNDOS * 1000)); corre = k < 1; } // por reloj: dura lo mismo aunque el equipo sea lento
    else if (k === 0) inicio = 0;
    const p = k, fin = soft(seg(p, .6, .8)), esc = ph ? Math.min(.5, v.aspect * 1.02) : Math.min(1, v.aspect * .6);
    pz.forEach(m => {
      const { c, i } = m.userData, f = desde[i], q = still ? 1 : soft(seg(p, .04 + i * .03, .34 + i * .03)), s = 1 - q, l = ph ? .62 : 1;
      m.position.set(c.x + f[0] * s * l, c.y + f[1] * s * (ph ? 1.5 : 1), c.z + f[2] * s); m.rotation.set(f[3] * s, f[4] * s * .75, f[5] * s * 1.3);
    });
    sombra.opacity = .13 * (1 - seg(p, .45, .56)); silueta.visible = sombra.opacity > 0;
    root.scale.setScalar(esc * lerp(ph ? 1 : .8, ph ? .86 : .82, fin));
    root.position.set(ph ? 0 : fin * v.aspect * 1.72, ph ? lerp(1, 1.75, fin) : lerp(.75, 0, fin), 0);
    root.rotation.set(mouse.sy * .12 + onda(t, .6, .03), lerp(-.35, 0, soft(seg(p, 0, .5))) + soft(seg(p, .56, .84)) * Math.PI * 2 + mouse.sx * .28 + onda(t, .45, .07), 0);
    v.key.position.set(lerp(-9, 9, seg(p, .42, .7)), 5, 8);
    big.classList.toggle('on', p < .6 && !still); say.classList.toggle('on', p > .66);
  };
  return compila();
}
export { start, render } from './nucleo.js';
