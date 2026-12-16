# Las Águilas Constructora · propuesta

Sitio estático con escenas 3D (Three.js). GitHub Pages publica la carpeta tal cual.

- `index.html`, `styles.css`: contenido y diseño.
- `src/*.js`: código. Tras cambiarlo: `npm install` y `npm run build` (genera `app.js`).
- `src/modelos.py`: modelos 3D hechos con Blender. Se regeneran con `bash src/modelos.sh <carpeta temporal>` (salen en `m/`).
- `src/plumas.json`: calco del águila del logo, pieza por pieza.
- `f/d` y `f/m`: cuadros de la portada (escritorio y celular), 0 a 119, siguen el scroll. La página usa los paquetes `f/*.bin`; si cambian: `node src/cuadros.mjs`. Pendiente: el paso de día a noche (cuadros 120 a 239 y los botones).
- `img/`: logo, planos y fotos tomados del sitio público del cliente.
- WhatsApp del cotizador: `index.html` y `src/main.js`.
- `noindex` activo. Quitarlo solo al publicar la versión definitiva.
