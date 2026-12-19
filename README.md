# Las Águilas Constructora · sitio web

Sitio estático (HTML, CSS y JS). GitHub Pages publica la rama `main` tal cual: no hace falta servidor ni Actions.

## Trabajar en local

```
npm install
npm run build     # arma dist/ (JS) e index.html (desde src/index.html)
npm start         # http://127.0.0.1:4173/
```

Después de cambiar `src/` hay que correr `npm run build` y subir también `index.html` y `dist/`.

## Dónde está cada cosa

- `src/index.html`: el contenido. Las fotos del catálogo se escriben como `<!--foto:NN|sizes|clase-->` y `tools/html.mjs` las cambia por su `<img>` con `srcset`, medidas y texto alternativo. **No editar `index.html` a mano**: se sobrescribe.
- `styles.css`: todo el diseño (tokens al inicio).
- `src/main.js`: arranque, entradas, encabezado, menú, servicios, proceso, maquinaria, contacto.
- `src/portada.js`: pantalla de carga (porcentaje real) y portada: secuencia de 75 cuadros ligada al desplazamiento en escritorio (`v/seq/`), video en bucle en teléfono (`v/movil.*`), imagen fija con movimiento reducido o datos limitados.
- `src/escenas.js`, `src/nucleo.js`: el águila 3D del logo (Three.js). Se descarga aparte y solo cuando la sección se acerca.
- `src/proyectos.js`: portafolio, filtros y ficha (galería).
- `src/cotizador.js`: cotizador en 5 pasos; arma el mensaje de WhatsApp. No calcula precios.
- `src/datos.js`: testimonios y correo Live. Vacíos = no aparecen.
- `src/catalogo.json`: las 68 fotos del catálogo del cliente con su clasificación (`obra`, `promo`, `ref`) y texto alternativo.

## Fotos

`tools/fotos.py` extrae las 68 fotos del PDF del catálogo con sus bytes originales y genera WebP de 800 y 1600 px:

```
uv run --with pymupdf --with pillow --with numpy python -I tools/fotos.py ruta/al/Las_Aguilas_Catalogo_v07.pdf
```

- Originales intactos: `assets/images/<carpeta>/original/`. Versiones web: `assets/images/<carpeta>/*.webp`.
- Carpetas: `projects`, `team`, `services`, `machinery`, `company`, `architecture`.
- Solo se usan en la página las de origen `obra` (41) y el mapa corporativo. Las `promo` (14, con texto o montaje) y las `ref` (13, parecen de banco de imágenes) quedan guardadas pero fuera de la página. `tools/html.mjs` se niega a poner una que no sea de obra.
- Las versiones web llevan una mejora clásica y suave (balance de blancos, niveles, ruido y nitidez, solo cuando la foto lo necesita); los originales quedan intactos. Si existe `assets/images/<carpeta>/ia/NN-slug.jpg` (versión escalada con IA, guardada a 1600 px), las versiones web salen de ella. Hay 20 así, y las 11 fotos propias del sitio en `img/` también están escaladas. Se descartaron las versiones «generativas» (inventaban rostros, piezas y mobiliario).
- Fotos con poca resolución (menos de 1,200 px de ancho): 64, 26, 32, 58, 08, 49, 15, 31, 62, 61, 54 y varias de 1,066 px. Sirven en tarjetas y collage, no a pantalla completa.
- `img/`: logo, planos y fotos que el cliente entregó antes (sin marca de agua). La portada es un render de Blender (`blender/escena.py`), rotulado «Animación ilustrativa».

## Pendiente de confirmar con el cliente

- Cifras: 425,000 m² (antes se dudaba entre 420,000 y 425,000), más de 180 obras y 100 % de entregas a tiempo.
- Dirección y teléfono de la sucursal Veracruz; si los fijos 222 890 1657 y 222 890 2320 siguen activos.
- Fotos originales sin el sello circular del logo (casi todas las del catálogo lo traen) y sin la fecha impresa en la vivienda.
- Si las 13 fotos marcadas `ref` son propias; la 40 trae marca de un banco de imágenes.
- Permiso para mostrar marcas de terceros: BBVA (sucursal) y Volkswagen Group Academy (foto 35, hoy fuera de la página).
- Nombres, clientes, fechas y ubicación de cada obra: el portafolio describe solo lo que se ve en cada foto.
- Testimonios con permiso y redes sociales oficiales (no hay ninguna enlazada).
- Que el 100 % de entregas a tiempo esté respaldado por la empresa antes de publicar.
- El mapa corporativo marca varios estados; confirmar presencia o usar uno solo con Puebla y Veracruz.
- Revisión legal del aviso de privacidad (versión breve en la página).

## Publicar

1. `npm run build` y revisar en local.
2. Quitar `<meta name="robots" content="noindex, nofollow">` de `src/index.html` solo al publicar la versión definitiva, y volver a construir.
3. Si se usa un dominio propio, cambiar la URL de `canonical`, `og:*`, JSON-LD, `robots.txt` y `sitemap.xml`.
4. Commit y push a `main`. GitHub Pages publica en uno o dos minutos.

El estado anterior al rediseño está en la etiqueta `respaldo-antes-rediseno`.
