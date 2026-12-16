import { T, scene, model, compila, clamp, ease, soft, back, seg, lerp, mouse, phone, still, progress, pinned } from './nucleo.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { toCreasedNormals, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import plumas from './plumas.json';
import { $, $$ } from './base.js';
const V3 = (x, y, z) => new T.Vector3(x, y, z), lienzo = n => $(`[data-v=${n}]`);
const onda = (t, f, a) => still ? 0 : Math.sin(t * f) * a;
export const vel = { y: 0 };

/** Desplaza el punto de fuga para dejar libre el lado del texto. */
const aparta = (v, x, y) => { const s = phone.matches ? [0, y] : [x, 0]; v.cam.setViewOffset(v.w, v.h, -v.w * s[0], -v.h * s[1], v.w, v.h); };

/** Prepara un modelo para "construirse": sube el trazo dorado y detras el volumen. */
function obra(o) {
  o.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o), y0 = b.min.y - .01, h = b.max.y - y0 + .03, inv = o.matrixWorld.clone().invert();
  const pv = new T.Plane(), pa = new T.Plane(), pb = new T.Plane(), mats = {}, es = [], solid = [];
  const lm = new T.LineBasicMaterial({ color: '#ffd48a', transparent: true, clippingPlanes: [pa, pb], toneMapped: false });
  o.traverse(k => {
    if (!k.isMesh) return; solid.push(k); const m = k.material;
    k.material = mats[m.name] ??= Object.assign(m.clone(), { clippingPlanes: [pv], clipShadows: true, side: T.DoubleSide, shadowSide: T.FrontSide });
    es.push(new T.EdgesGeometry(k.geometry, 25).applyMatrix4(inv.clone().multiply(k.matrixWorld)));
  });
  const ln = new T.LineSegments(mergeGeometries(es), lm); o.add(ln);
  return { o, h, set(w, s) {
    o.updateWorldMatrix(true, false); const M = o.matrixWorld;
    pa.set(V3(0, -1, 0), y0 + h * w).applyMatrix4(M); pb.set(V3(0, 1, 0), -(y0 + h * s)).applyMatrix4(M); pv.set(V3(0, -1, 0), y0 + h * s).applyMatrix4(M);
    ln.visible = w > .001 && s < .999; lm.opacity = .85; solid.forEach(k => k.visible = s > .001);
  } };
}
const limpia = (o, n) => o.getObjectByName(n);

/* ---------- El aguila del logo, pieza por pieza ---------- */
function aguila() {
  const sec = $('.eagle'), v = scene(lienzo('aguila'), { fov: 30, z: 14, key: 3.2 }), root = new T.Group(); v.s.add(root);
  const tono = ['#c9d0d8', '#27364c', '#c9d0d8', '#223046', '#51688a', '#1c293d', '#e00d14', '#ffae1a'], ld = new SVGLoader();
  const desde = [[-5, 4.2, 4, 1.2, -1.4, .5], [4.8, 3.6, -5, -1, .8, 1.4], [-6.4, .4, -3, .6, 1.8, -.8], [6.2, .8, 3.4, -.7, -1.6, .6], [-4.6, -3.6, 2.6, 1.5, .7, 1], [1.2, 4.6, -7, -1.2, 1, -1.2], [5, -3.4, 1.5, .9, -1.2, -.9], [.6, -4.6, 5, -1.3, 1.3, .8]];
  const pz = plumas.map(([, d], i) => {
    const sh = ld.parse(`<svg><path d="${d}"/></svg>`).paths[0].toShapes();
    let g = new T.ExtrudeGeometry(sh, { depth: 20, bevelThickness: 7, bevelSize: 3.2, bevelOffset: -3, bevelSegments: 4, curveSegments: 40 });
    g.translate(-455, -300, 0); g.rotateX(Math.PI); g.scale(.0092, .0092, .0092); const a = g.attributes.position;
    for (let k = 0; k < a.count; k++) { const x = a.getX(k) - 3.1; a.setZ(k, a.getZ(k) - x * x * .022 + [0, -.12, .05, -.08, .12, -.02, .1, .2][i]); }
    g = toCreasedNormals(g, .6); g.computeBoundingBox(); const c = g.boundingBox.getCenter(V3()); g.translate(-c.x, -c.y, -c.z);
    const met = i < 6; const m = new T.Mesh(g, new T.MeshPhysicalMaterial({ color: tono[i], metalness: met ? .88 : .25, roughness: met ? .27 : .3, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: met ? 1.5 : 1.1 }));
    m.userData = { c, i }; root.add(m); return m;
  });
  const say = $('.eagle .say'), big = $('.eagle .lema');
  v.tick = t => {
    const p = pinned(sec), ph = phone.matches, en = clamp(1 - sec.getBoundingClientRect().top / innerHeight);
    const esc = ph ? Math.min(.5, v.aspect * 1.02) : Math.min(1, v.aspect * .6), fin = soft(seg(p, .6, .8));
    pz.forEach(m => {
      const { c, i } = m.userData, f = desde[i], k = still ? 1 : lerp(soft(seg(p, i * .03, .34 + i * .03)), seg(p, 0, .34 + i * .03), .35), r = 1 - k, ab = .92 + (1 - en) * .8, q = ph ? .62 : 1;
      m.position.set(c.x + f[0] * r * ab * q, c.y + f[1] * r * ab * (ph ? 1.5 : 1) + onda(t + i * 2, .7, .16) * r, c.z + f[2] * r);
      m.rotation.set(f[3] * r + onda(t + i, .5, .14) * r, f[4] * r * .75 + onda(t + i * 2, .4, .1) * r, f[5] * r * 1.3);
    });
    root.scale.setScalar(esc * lerp(1, ph ? .86 : .82, fin));
    root.position.set(ph ? 0 : fin * v.aspect * 1.72, ph ? fin * 1.75 : lerp(.25, 0, fin), 0);
    root.rotation.set(mouse.sy * .12 + onda(t, .6, .03), lerp(-.75, 0, soft(seg(p, 0, .5))) + soft(seg(p, .56, .84)) * Math.PI * 2 + mouse.sx * .28 + onda(t, .45, .07), 0);
    v.key.position.set(lerp(-9, 9, seg(p, .42, .7)), 5, 8);
    big.classList.toggle('on', p < .52); say.classList.toggle('on', p > .68 || still);
  };
  return compila(v);
}

/* ---------- Piezas de obra flotando entre las cifras ---------- */
// modelo, x (-1 a 1), altura, profundidad, escala, giro, velocidad, [x, altura, escala] en telefono
const PIEZAS = [['casco', -.50, -.1, 1.5, 1.75, [.14, .5, .08], 1, [.1, 1.5, 2.3]], ['viga', -.86, -3.4, -1, 1.15, [.5, .8, .35], 1.25], ['block', .30, -5.4, 1, 1.1, [.6, .5, .2], 1.5], ['castillo', .95, -4.6, -2, 1.1, [.35, .4, -.5], 1.1],
    ['nivel', -.18, 4.6, -1.5, 1, [.25, -.5, .35], .8], ['rodillo', -.78, 3.4, 0, .95, [.2, .5, -.5], 1.15], ['dron', .30, 4.9, -2.4, 1.35, [.35, .5, .05], .7], ['block', -.52, -7.6, -3, 1, [1.2, .3, .5], .9],
    ['gancho', .88, 5.4, -1, .85, [0, .6, 0], 1.3], ['viga', .52, -8.6, -4, 1.2, [.3, -.9, -.4], .85], ['casco', -.66, -10, -2, .9, [.3, .7, -.3], 1.05], ['nivel', .2, -10.6, .5, .9, [.4, .5, -.25], 1.2], ['block', .78, 8.8, -3.5, .9, [.4, 1, .4], .8]];
const flota = () => flotar('flota', $('.figs'), PIEZAS, 17);
const contacto = () => phone.matches ? null : flotar('contacto', $('.contact'), [['dron', .62, 1.9, .5, 1.1, [.35, -.5, .05], .35], ['viga', -.12, -3.5, -3, .9, [.4, .9, .3], 1.2]], 6);
async function flotar(nombre, sec, lista, viaje) {
  const v = scene(lienzo(nombre), { fov: 32, z: 13, key: 2.3 }); v.s.add(new T.DirectionalLight('#ff8a5c', .9).translateX(-6));
  const it = await Promise.all(lista.slice(0, phone.matches ? 9 : 13).map(async (d, i) => { const o = await model(d[0]), g = new T.Group(); g.add(o); v.s.add(g); const he = o.children.length ? [0, 1, 2, 3].map(k => limpia(o, `helice${k}`)).filter(Boolean) : []; return { g, d, i, he, ex: 0, ey: 0 }; }));
  const q = V3(); let g = 0;
  v.tick = (t, dt) => {
    g += (clamp(vel.y * .00035, -.9, .9) - g) * Math.min(1, dt * 4);
    const p = progress(sec), half = Math.tan(16 * Math.PI / 180);
    for (const a of it) {
      let [, x, y, z, s, r, w, tel] = a.d; if (tel && phone.matches) [x, y, s] = tel; const H = (13 - z) * half, W = H * v.aspect, k = phone.matches ? .5 : 1;
      a.g.position.set(x * W * (phone.matches ? .95 : .92), y * (phone.matches ? 1.1 : 1) + (p - .46) * viaje * w + onda(t + a.i * 1.7, .8, .14), z);
      q.copy(a.g.position).project(v.cam); const dx = q.x - mouse.sx, dy = -q.y - mouse.sy, f = Math.max(0, .42 - Math.hypot(dx, dy)) * 2.2;
      a.ex += ((mouse.x || mouse.y ? dx * f * 3 : 0) - a.ex) * Math.min(1, dt * 5); a.ey += ((mouse.x || mouse.y ? -dy * f * 3 : 0) - a.ey) * Math.min(1, dt * 5);
      a.g.position.x += a.ex; a.g.position.y += a.ey; a.g.scale.setScalar(s * k * (phone.matches ? .92 : 1));
      const gi = a.d[0] === 'gancho' ? .15 : a.d[0] === 'casco' ? .28 : 1; a.g.rotation.set(r[0] + g * w * gi + (p - .5) * 2.2 * w * gi + onda(t + a.i, .6, .08) + a.ey * .5, r[1] + (p - .5) * 3 * w * gi + a.ex * .6, r[2] + onda(t + a.i * 3, .5, .07));
      a.he.forEach((h, i) => h.rotation.y = t * (i % 2 ? 26 : -26));
    }
  };
  return compila(v);
}

/* ---------- Portada: la grua sube acero y el dron supervisa, sobre el video ---------- */
async function portada() {
  const sec = $('.hero'), v = scene(lienzo('portada'), { fov: 24, z: 16, key: 2 }), alto = 2 * 16 * Math.tan(12 * Math.PI / 180); v.s.environmentIntensity = .55; v.key.color.set('#ffdcae');
  const [g, b, d] = await Promise.all(['gancho', 'viga', 'dron'].map(n => model(n))), pen = new T.Group(), vu = new T.Group(); g.position.y = -5.2; b.position.y = -7.15; b.scale.setScalar(.82);
  const sl = new T.LineSegments(new T.BufferGeometry().setFromPoints([V3(0, -5.95, 0), V3(0, -6.75, -1.2), V3(0, -5.95, 0), V3(0, -6.75, 1.2)]), new T.LineBasicMaterial({ color: '#8a929c' })); b.add(sl); sl.position.y = 7.15 / .82; sl.scale.setScalar(1 / .82);
  const luz = new T.Mesh(new T.ConeGeometry(1.1, 5, 40, 1, true).translate(0, -2.5, 0), new T.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: .09, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); luz.rotation.x = .35;
  pen.add(g, b); vu.add(d, luz); v.s.add(pen, vu); const he = [0, 1, 2, 3].map(k => limpia(d, `helice${k}`)); let vacio = false, ang = 0, va = 0, px = 0;
  v.tick = (t, dt) => {
    const p = pinned(sec), ph = phone.matches, W = alto * v.aspect, a = soft(seg(p, .1, .22)) * (1 - soft(seg(p, .4, .5))), f = seg(p, .46, .88);
    pen.visible = !ph && !still && a > 0; vu.visible = !still && f > 0 && f < 1;
    if (!pen.visible && !vu.visible) { if (vacio) return false; vacio = true; return; } vacio = false;
    va += (-ang * 8 - va * .9 + clamp(vel.y * .0008, -1.6, 1.6)) * dt; ang = clamp(ang + va * dt, -.4, .4);
    pen.scale.setScalar(.6); pen.position.set(W * .41, alto / 2 + lerp(5.2, .95, a), 1); pen.rotation.z = ang + Math.sin(t * .8) * .02; b.rotation.y = .9 + t * .16;
    const k = soft(seg(f, 0, .3)), z = soft(seg(f, .72, 1)), x = W * (ph ? lerp(.8, .22, k) - Math.sin(f * 5) * .22 : lerp(.7, .33, k) - Math.sin(f * 5.4) * .24) + z * W * .7, y = (ph ? -.4 : .9) + Math.sin(f * 8) * .5 + onda(t, 1.5, .07) + z * 2.6;
    vu.scale.setScalar(ph ? .52 : .72); vu.rotation.set(.28, -.5 + Math.sin(f * 4) * .7, clamp((px - x) * 5, -.5, .5)); px += (x - px) * Math.min(1, dt * 5); vu.position.set(x, y, 2);
    he.forEach((h, i) => h.rotation.y = t * (i % 2 ? 34 : -34));
  };
  return compila(v);
}

/* ---------- Gancho de grua con una viga, frente a las fotos ---------- */
async function gancho() {
  const sec = $('.works'), v = scene(lienzo('gancho'), { fov: 24, z: 16, key: 3 }), [g, b] = await Promise.all([model('gancho'), model('viga')]);
  const pen = new T.Group(), alto = 2 * 16 * Math.tan(12 * Math.PI / 180); g.position.y = -5.2; b.rotation.y = Math.PI / 2; b.position.set(0, -7.15, 0); b.scale.setScalar(.82);
  const l = new T.BufferGeometry().setFromPoints([V3(0, -5.95, 0), V3(-1.2, -6.75, 0), V3(0, -5.95, 0), V3(1.2, -6.75, 0)]), sl = new T.LineSegments(l, new T.LineBasicMaterial({ color: '#20262e' }));
  pen.add(g, b, sl); v.s.add(pen); let ang = 0, va = 0;
  v.tick = (t, dt) => {
    const p = pinned(sec), ph = phone.matches, s = ph ? .34 : .42, en = soft(clamp(1 - sec.getBoundingClientRect().top / innerHeight));
    va += (-ang * 9 - va * 1.1 + clamp(vel.y * .0011, -2.2, 2.2)) * dt; ang = clamp(ang + va * dt, -.5, .5);
    pen.scale.setScalar(s); pen.position.set(alto * v.aspect / 2 * (ph ? .56 : lerp(.60, .80, p)), alto / 2 + lerp(3.4, ph ? .7 : .62, en), 0);
    pen.rotation.set(0, 0, still ? 0 : ang + Math.sin(t * .9) * .018); b.rotation.y = Math.PI / 2 + .35 + onda(t, .4, .25) + p * 1.2; sl.rotation.y = b.rotation.y - Math.PI / 2;
  };
  return compila(v);
}

/* ---------- Del plano real al edificio ---------- */
async function plano() {
  const sec = $('.plans'), v = scene(lienzo('plano'), { fov: 34, shadows: true, key: 2.6 }), m = await model('agencia', true), giro = new T.Group(); v.s.add(giro);
  const tx = await new T.TextureLoader().loadAsync('img/plano-planta.webp'); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
  const corte = new T.Plane(V3(-1, 0, 0), 0), pm = new T.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false, depthWrite: false, clippingPlanes: [corte] });
  const hoja = new T.Mesh(new T.PlaneGeometry(6.6, 5.47), pm); hoja.rotation.x = -Math.PI / 2; hoja.position.y = -.07; giro.add(hoja);
  const som = new T.Mesh(new T.PlaneGeometry(14, 14), new T.ShadowMaterial({ opacity: .5 })); som.rotation.x = -Math.PI / 2; som.position.y = -.065; som.receiveShadow = true; giro.add(som);
  const caja = new T.Group(); caja.add(m); caja.scale.setScalar(.92); giro.add(caja); const o = obra(m);
  const regla = new T.Mesh(new T.BoxGeometry(.02, .02, 5.8), new T.MeshBasicMaterial({ color: '#ffd48a', toneMapped: false })); giro.add(regla);
  const flat = $('.plans .flat'), ph3 = $$('.plans .ph'), a = V3(0, 9.9, .02), z = V3(4.6, 3.9, 7.2), mira = V3();
  v.tick = t => {
    const p = pinned(sec), f = still ? 1 : seg(p, .0, .2), d = seg(p, .25, .4), c = soft(seg(p, .4, .6));
    flat.style.clipPath = `inset(0 ${100 - f * 100}% 0 0)`; flat.style.opacity = 1 - seg(p, .22, .29);
    ph3.forEach((e, i) => e.classList.toggle('on', i === (p < .27 ? 0 : p < .56 ? 1 : 2)));
    corte.constant = lerp(-3.35, 3.4, d); regla.position.set(corte.constant, 0, 0); regla.visible = d > 0 && d < 1; pm.opacity = lerp(1, .42, seg(p, .66, .9));
    const lej = phone.matches ? 1.95 : clamp(1.75 / v.aspect, .95, 1.5); v.cam.position.lerpVectors(a, z, c).multiplyScalar(lej); v.cam.up.set(0, lerp(0, 1, c), -1 + c).normalize(); v.cam.lookAt(mira.set(0, c * .35, 0)); aparta(v, .225, .2);
    giro.rotation.y = c * (seg(p, .5, 1) * .9 - .35 + mouse.sx * .12) + onda(t, .3, .03) * c; giro.updateMatrixWorld(true);
    o.set(soft(seg(p, .54, .74)), soft(seg(p, .64, .9)));
  };
  return compila(v);
}

/* ---------- Servicios: cuatro maquetas que se arman ---------- */
async function servicios() {
  const sec = $('.serv .track'), v = scene(lienzo('servicios'), { fov: 30, shadows: true, key: 2.8 }), items = $$('.slist li');
  const [nv, ca, cs, mu, dr, ro] = await Promise.all(['nave', 'calle', 'casa', 'muro', 'dron', 'rodillo'].map(n => model(n, true)));
  const R = [0, 1, 2, 3].map(() => { const g = new T.Group(); v.s.add(g); return g; });
  const toma = (o, l) => Object.fromEntries(l.split(' ').map(n => { const k = limpia(o, n); return [n, { k, p: k.position.clone() }]; }));
  const pon = (e, x, y, z) => e.k.position.set(e.p.x + x, e.p.y + y, e.p.z + z);
  R[0].add(nv); const N = toma(nv, 'losa estructura largueros techo1 techo2 muro_atras muro_frente lado1 lado2 detalles');
  R[1].add(ca); ca.position.y = .45; ca.scale.setScalar(1.25); const C = toma(ca, 'terreno tubo base1 base2 carpeta pintura banqueta detalles');
  R[2].add(cs, dr); dr.scale.setScalar(.5); const casa = obra(cs), he = [0, 1, 2, 3].map(i => limpia(dr, `helice${i}`));
  const luz = new T.Mesh(new T.ConeGeometry(1.5, 2.5, 48, 1, true).translate(0, -1.25, 0), new T.MeshBasicMaterial({ color: '#ffd48a', transparent: true, opacity: .13, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); R[2].add(luz);
  R[3].add(mu, ro); mu.scale.setScalar(1.35); mu.position.y = -.5; ro.scale.setScalar(.52); const U = toma(mu, 'piso loseta muros pintura cancel detalles'), cp = new T.Plane(), pin = U.pintura.k;
  pin.traverse(k => { if (k.isMesh) { k.material = k.material.clone(); k.material.clippingPlanes = [cp]; } });
  v.tick = t => {
    const p = pinned(sec) * 4, i = Math.min(3, Math.floor(p)), fr = Math.min(1, p - i), f = i < 3 ? i + soft(seg(fr, .8, 1)) : 3, act = Math.min(3, Math.round(f));
    items.forEach((e, k) => { e.classList.toggle('on', k === act); e.style.setProperty('--p', clamp(p - k)); });
    const lej = phone.matches ? 19.5 : clamp(19 / v.aspect, 10.4, 15); v.cam.position.set(0, lej * .42, lej * .9); v.cam.lookAt(0, .35, 0); aparta(v, .2, v.aspect > .52 ? -.2 : -.16);
    R.forEach((g, k) => {
      const d = k - f; g.visible = Math.abs(d) < .98; if (!g.visible) return; g.position.set(phone.matches ? d * 6.4 : 0, phone.matches ? 0 : -d * 5.4, 0); g.rotation.y = -.55 + d * 1.4 + (clamp(p - k) - .5) * .7 + mouse.sx * .15;
      const q = still ? 1 : seg(p - k, -.16, .68); g.updateMatrixWorld(true);
      if (k === 0) {
        const e = (a, b) => 1 - ease(seg(q, a, b)), r = e(.1, .4); N.estructura.k.scale.y = N.estructura.k.userData.s ??= N.estructura.k.scale.y; pon(N.estructura, 0, r * 2.6, 0); pon(N.largueros, 0, e(.3, .6) * 3.2, 0);
        const a = e(.5, .85), b = e(.58, .95), c = e(.35, .72); pon(N.techo1, 0, a * 3.2, a * 1.8); pon(N.techo2, 0, b * 3.6, -b * 1.8); pon(N.muro_atras, 0, c * .4, -c * 3); pon(N.muro_frente, 0, c * .4, c * 2.6); pon(N.lado1, -c * 2.4, c * .3, 0); pon(N.lado2, c * 2.4, c * .3, 0); N.detalles.k.visible = q > .8; pon(N.detalles, 0, (1 - back(seg(q, .8, 1))) * -.5, 0);
      } else if (k === 1) {
        const c = (n, a, x, y) => { const e = 1 - ease(seg(q, a, a + .26)); C[n].k.visible = e < .98; pon(C[n], x * e, y * e, 0); }; C.terreno.k.visible = true;
        c('tubo', .04, 4, 0); c('base1', .18, 0, 2.4); c('base2', .32, 0, 2.6); c('carpeta', .46, -3.4, .12); c('pintura', .6, -3.4, .1); c('banqueta', .62, 0, 2); c('detalles', .74, 0, 2.6);
      } else if (k === 2) {
        const s = soft(seg(q, .1, .95)); casa.set(soft(seg(q, 0, .6)), s); const an = t * .5; dr.position.set(Math.cos(an) * 1.1, 2.75 + onda(t, 1.6, .06), Math.sin(an) * .7); dr.rotation.set(Math.sin(an) * .1, -an, Math.cos(an) * .1);
        he.forEach((h, n) => h.rotation.y = still ? n : t * (n % 2 ? 30 : -30)); luz.position.copy(dr.position).y -= .1; luz.material.opacity = .1 + onda(t, 3, .03);
      } else {
        const s = seg(q, .25, .95), x = lerp(-.36, 1.34, s); cp.set(V3(-1, 0, 0), x).applyMatrix4(mu.matrixWorld); const e = 1 - ease(seg(q, 0, .35)); pon(U.loseta, 0, e * 1.8, 0); pon(U.cancel, 0, 0, e * 2.4);
        pon(U.detalles, 0, (1 - back(seg(q, .5, .8))) * 1.6, 0); U.detalles.k.visible = q > .5; ro.position.set(x * 1.35 - .02, .72 + Math.sin(s * 26) * .55, -1.36); ro.rotation.set(-.18, 0, 0); ro.visible = q > .2;
      }
    });
  };
  return compila(v);
}

/* ---------- Maqueta del cotizador ---------- */
const TIPOS = ['nave', 'agencia', 'casa', 'muro', 'calle']; export const cotiza = { tipo: 0, talla: .46 };
async function maqueta() {
  const c = lienzo('maqueta'), v = scene(c, { fov: 28, shadows: true, key: 3 }), giro = new T.Group(); v.s.add(giro); v.key.position.set(-4, 7, 5);
  const ob = (await Promise.all(TIPOS.map(n => model(n, true)))).map((m, i) => { const g = new T.Group(); if (i === 4) m.position.y = .68; g.add(m); giro.add(g); return { g, ...obra(m) }; });
  const som = new T.Mesh(new T.CircleGeometry(7, 48), new T.ShadowMaterial({ opacity: .38 })); som.rotation.x = -Math.PI / 2; som.position.y = -.09; som.receiveShadow = true; v.s.add(som);
  let cur = 0, k = 0, esc = .8, ry = -.6, vy = 0, drag = null;
  c.onpointerdown = e => { drag = e.clientX; c.setPointerCapture(e.pointerId); }; c.onpointermove = e => { if (drag !== null) { vy = (e.clientX - drag) * .01; ry += vy; drag = e.clientX; } }; c.onpointerup = c.onpointercancel = () => drag = null;
  v.tick = (t, dt) => {
    if (cur !== cotiza.tipo) { k -= dt * 2.6; if (k <= 0) { k = 0; cur = cotiza.tipo; } } else k = still ? 1 : Math.min(1, k + dt * .62);
    esc += (lerp(.8, 1.5, cotiza.talla) - esc) * Math.min(1, dt * 7); if (drag === null) { ry += vy + (still ? 0 : dt * .16); vy *= .93; } giro.rotation.y = ry + mouse.sx * .15; giro.scale.setScalar(esc);
    v.cam.position.set(0, 4.5, phone.matches ? 11.6 : clamp(13 / v.aspect, 9.2, 12.5)); v.cam.lookAt(0, .55, 0); giro.updateMatrixWorld(true);
    ob.forEach((o, i) => { o.g.visible = i === cur; if (i === cur) o.set(soft(seg(k, 0, .6)), soft(seg(k, .25, 1))); });
  };
  return compila(v);
}

/* ---------- Pie: la excavadora levanta el nombre ---------- */
async function patio() {
  const sec = $('.yard'), v = scene(lienzo('patio'), { fov: 22, key: 3 }), e = await model('excavadora'), R = new T.Group(), P1 = new T.Group(), P2 = new T.Group(); v.s.add(R); R.add(e);
  R.updateMatrixWorld(true); P1.position.set(.45, .95, .2); P2.position.set(2.02, 2.55, .2); R.add(P1, P2); R.updateMatrixWorld(true); P1.attach(limpia(e, 'pluma')); P2.attach(limpia(e, 'brazo')); P1.attach(P2);
  const L = $$('.word i');
  let x = 0;
  v.tick = t => {
    const r = sec.getBoundingClientRect(), p = still ? 1 : clamp((innerHeight * 1.02 - r.top) / (r.height * 1.02)), z = 16, H = 2 * z * Math.tan(11 * Math.PI / 180), W = H * v.aspect, s = phone.matches ? .5 : .86;
    v.cam.position.set(0, 1.1, z); v.cam.lookAt(0, H / 2 - .25, 0); const nx = lerp(-W / 2 - 3 * s, W * (phone.matches ? .365 : .382) - .9 * s, soft(p)), dv = nx - x; x = nx; R.position.x = x; R.scale.setScalar(s); R.rotation.y = -.22;
    const c = t * 1.1 + p * 9; P1.rotation.z = Math.sin(c) * .11 - .06; P2.rotation.z = Math.cos(c * .9) * .26; R.position.y = Math.abs(dv) > .002 ? Math.sin(t * 40) * .008 : 0;
    L.forEach((l, i) => { const at = .05 + .72 * (i + .5) / L.length, u = clamp(((x + 1.6 * s) / W + .5 - at) * 5 + .6); l.style.transform = `translateY(${(1 - ease(u)) * 104}%)`; });
  };
  return compila(v);
}
export const escenas = [portada, aguila, flota, gancho, plano, servicios, maqueta, contacto, patio];
