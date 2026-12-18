# Las Águilas Constructora · propuesta

Sitio estático (HTML, CSS y JS). GitHub Pages publica la rama `main` tal cual.

- Ver en local: `npm install`, `npm start` y abrir http://127.0.0.1:4173/
- `index.html`, `styles.css`: contenido y diseño.
- `src/*.js`: código. Tras cambiarlo: `npm run build` (genera `app.js`).
- `src/datos.js`: testimonios y correo Live. Vacíos = no aparecen en la página.
- `src/escenas.js`: águila del logo (Three.js). `src/plumas.json`: su calco, pieza por pieza.
- `src/secciones.js`: planos, servicios y cotizador.
- `v/`: video de la portada (escritorio 16:9 y celular 4:3, WebM VP9 y MP4 H.264) y su imagen fija. Escena de Blender: `blender/escena.py`; compresión: `blender/video.sh`.
- `img/`: logo, planos y fotos del cliente. Generadas con IA, siempre rotuladas «Imagen ilustrativa»: `supervision`, `herramientas`, `casa`, `agencia-*` y el video de la portada (modelo 3D renderizado en Blender). `casco` también es generado, con el logo real encima.
- WhatsApp del cotizador: `index.html` y `src/main.js`.
- `noindex` activo. Quitarlo solo al publicar la versión definitiva.

## Pendiente de confirmar con el cliente

- Metros cuadrados: 420,000 o 425,000 (hoy dice 425,000).
- Correo Live, antes de llenarlo en `src/datos.js`.
- Datos de la oficina Veracruz y si los fijos 222 890 siguen activos.
- Dependencia y siglas de la certificación (STPS, DC-3, REPSE).
- Foto nítida de terracerías, fotos de maquinaria y de servicios propios; testimonios con permiso.
- Permiso para mostrar marcas de terceros (BBVA en una foto, KIA en el plano).
