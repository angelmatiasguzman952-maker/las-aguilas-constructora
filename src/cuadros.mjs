// Empaca los cuadros de f/d y f/m en dos archivos por tamaño, para pedirlos en 2 descargas y no en 240.
// Formato: uint32 cantidad, luego [uint16 cuadro, uint32 bytes] por cada uno, luego los .webp seguidos.
import fs from 'node:fs';
import assert from 'node:assert';
const INTRO = 22, BUILT = 119, DAY = 143, NIGHT = 238, paso = (a, b, s) => Array.from({ length: Math.floor((b - a) / s) + 1 }, (_, i) => a + i * s);
// primero la entrada, luego saltos cada vez mas finos: asi el scroll responde aunque falte descarga
const partes = {
  1: [...new Set([...paso(0, INTRO, 1), ...[8, 4, 2, 1].flatMap(s => paso(0, BUILT, s))])],
  2: [...new Set([DAY, NIGHT, ...[4, 2, 1].flatMap(s => paso(BUILT + 1, NIGHT, s))])],
};
assert.deepEqual([...partes[1], ...partes[2]].sort((a, b) => a - b), paso(0, NIGHT, 1));
// shortcut: sin video de dia a noche no hay parte 2; al poner f/*/120-238 se vuelve a empacar sola
if (!fs.existsSync('f/d/120.webp')) delete partes[2];
for (const set of ['d', 'm']) for (const [n, orden] of Object.entries(partes)) {
  const datos = orden.map(i => fs.readFileSync(`f/${set}/${String(i).padStart(3, '0')}.webp`)), cab = Buffer.alloc(4 + 6 * orden.length);
  cab.writeUInt32LE(orden.length, 0); orden.forEach((i, k) => { cab.writeUInt16LE(i, 4 + 6 * k); cab.writeUInt32LE(datos[k].length, 6 + 6 * k); });
  fs.writeFileSync(`f/${set}${n}.bin`, Buffer.concat([cab, ...datos])); console.log(`f/${set}${n}.bin`, orden.length);
}
