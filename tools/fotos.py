# Extrae las 68 fotos del catalogo del cliente (bytes originales, sin recomprimir) y genera WebP para la web.
# Uso: uv run --with pymupdf --with pillow --with numpy python -I tools/fotos.py <catalogo.pdf>
# Salida: assets/images/<carpeta>/original/NN-slug.jpg, assets/images/<carpeta>/NN-slug-{800,1600}.webp y src/catalogo.json
import json, os, re, sys
import numpy as np
import pymupdf
from PIL import Image, ImageEnhance, ImageFilter

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# n: (carpeta, slug, origen, alt). origen: obra = foto de obra; promo = pieza grafica con texto o montaje;
# ref = parece de banco de imagenes, falta que el cliente confirme si es propia. Solo «obra» se usa en la pagina.
FOTOS = {
 1: ('company', 'imagen-institucional', 'promo', 'Gráfico promocional con casco, planos y una ciudad'),
 2: ('company', 'calculos-estructurales', 'promo', 'Pieza promocional de cálculo estructural sobre un edificio en obra negra'),
 3: ('company', 'levantamientos-topograficos', 'promo', 'Pieza promocional de levantamientos topográficos'),
 4: ('company', 'supervision-promocional', 'promo', 'Pieza promocional de supervisión sobre una obra con cimbras'),
 5: ('projects', 'colado-cimentacion-rotulo', 'promo', 'Vista aérea de un colado de cimentación con rótulo sobrepuesto'),
 6: ('projects', 'cimentacion-vista-aerea', 'obra', 'Vista aérea de una cimentación con cimbras de madera, bomba de concreto y camiones mezcladores'),
 7: ('projects', 'cimentacion-camion-mezclador', 'obra', 'Cuadrilla en trabajos de cimentación con un camión mezclador al fondo'),
 8: ('machinery', 'compactadora-neumaticos', 'obra', 'Compactadora de neumáticos sobre asfalto nuevo en una carretera de montaña'),
 9: ('services', 'taller-estructura-metalica', 'obra', 'Taller con polipasto y piezas de acero en fabricación'),
 10: ('services', 'adecuacion-interiores-tablaroca', 'obra', 'Perfiles metálicos de tablaroca para divisiones interiores'),
 11: ('team', 'coordinacion-junto-a-cimbras', 'obra', 'Personal con casco reunido junto a cimbras de madera'),
 12: ('company', 'revision-planos-referencia', 'ref', 'Persona con planos frente a un edificio en construcción'),
 13: ('projects', 'armado-acero-cimentacion', 'obra', 'Armado de varilla y estribos en una cimentación corrida'),
 14: ('projects', 'cimentacion-vista-cenital', 'obra', 'Vista cenital de zapatas y cimbras en una cimentación'),
 15: ('company', 'armado-vertical-referencia', 'ref', 'Personal trabajando en un armado vertical de acero'),
 16: ('company', 'trabajos-construccion-referencia', 'ref', 'Operario sobre una estructura con grúa al fondo'),
 17: ('machinery', 'equipo-industrial', 'obra', 'Equipo industrial amarillo en un terreno de trabajo junto a una camioneta'),
 18: ('machinery', 'pavimentacion-asfaltica-referencia', 'ref', 'Personal y pavimentadora durante el tendido de asfalto'),
 19: ('company', 'planeacion-promocional', 'promo', 'Composición promocional con planos, casco y maquinaria'),
 20: ('company', 'coordinacion-estructuras-referencia', 'ref', 'Personal frente a columnas y andamios'),
 21: ('services', 'fabricacion-placas-acero', 'obra', 'Perfiles de acero con placas perforadas en fabricación'),
 22: ('machinery', 'motoniveladora-terraceria', 'obra', 'Motoniveladora nivelando tierra en trabajos de terracería'),
 23: ('projects', 'trabajos-altura-terraza', 'obra', 'Personal trabajando en la terraza de un edificio, con la ciudad al fondo'),
 24: ('machinery', 'excavadora-excavacion', 'obra', 'Excavadora en una zona de excavación junto a un edificio'),
 25: ('projects', 'carretera-asfaltada', 'obra', 'Carretera asfaltada con acotamiento en un paisaje abierto'),
 26: ('projects', 'colado-concreto-mezclador', 'obra', 'Camión mezclador y personal colando concreto en una cimentación'),
 27: ('company', 'equipo-proteccion-promocional', 'promo', 'Imagen promocional de casco y chaleco'),
 28: ('company', 'compactacion-promocional', 'promo', 'Pieza promocional de compactación con texto sobrepuesto'),
 29: ('services', 'ensamble-perfiles-acero', 'obra', 'Ensamble de perfiles de acero con cadenas en un taller'),
 30: ('machinery', 'rodillo-camino-terraceria', 'obra', 'Rodillo compactador sobre un camino de terracería'),
 31: ('company', 'cimentacion-profunda-referencia', 'ref', 'Maniobra de colocación de una armadura de acero con perforadora'),
 32: ('projects', 'pasillo-locales', 'obra', 'Pasillo con locales y cubierta metálica traslúcida'),
 33: ('company', 'compactacion-suelo-promocional', 'promo', 'Pieza promocional de compactación de suelo'),
 34: ('company', 'supervision-referencia', 'ref', 'Personal sobre una losa con acero de refuerzo al atardecer'),
 35: ('architecture', 'edificio-volkswagen-group-academy', 'obra', 'Fachada de un edificio con el rótulo Volkswagen Group Academy'),
 36: ('company', 'mapa-presencia', 'promo', 'Mapa de México con los estados donde trabaja la empresa'),
 37: ('machinery', 'fresadora-rehabilitacion-vial', 'obra', 'Fresadora y camión de volteo en la rehabilitación de una carretera'),
 38: ('company', 'armado-acero-referencia', 'ref', 'Trabajador junto a armaduras de refuerzo vertical'),
 39: ('projects', 'refuerzo-cimentacion-letrero', 'obra', 'Parrilla de acero en una excavación y letrero con los datos de la obra'),
 40: ('company', 'bombeo-concreto-referencia', 'ref', 'Colocación de concreto bombeado sobre acero de refuerzo'),
 41: ('projects', 'colado-losa', 'obra', 'Personal distribuyendo concreto sobre una losa con acero de refuerzo'),
 42: ('projects', 'zapata-aislada', 'obra', 'Parrilla de acero y arranque de columna en una zapata aislada'),
 43: ('projects', 'nave-industrial-exterior', 'obra', 'Exterior de una nave industrial con personal y trabajos en proceso'),
 44: ('projects', 'armaduras-pilas-cimentacion', 'obra', 'Jaulas de acero para pilas de cimentación preparadas en la obra'),
 45: ('team', 'personal-frente-a-excavadora', 'obra', 'Tres personas con casco frente a una excavadora'),
 46: ('team', 'equipo-cinco-personas', 'obra', 'Cinco integrantes del equipo con chalecos y cascos en una obra'),
 47: ('company', 'supervision-planos-referencia', 'ref', 'Persona con chaleco y planos frente a una estructura'),
 48: ('company', 'colocacion-concreto-referencia', 'ref', 'Cuadrilla distribuyendo concreto sobre una superficie reforzada'),
 49: ('projects', 'cimbra-madera', 'obra', 'Cimbra de madera longitudinal con acero de refuerzo'),
 50: ('company', 'proyectos-ejecutivos-promocional', 'promo', 'Pieza promocional de proyectos ejecutivos con herramientas'),
 51: ('machinery', 'motoniveladora-nivelacion', 'obra', 'Motoniveladora sobre terreno recién movido'),
 52: ('company', 'coordinacion-planos-referencia', 'ref', 'Personal con equipo de protección revisando planos, vista desde arriba'),
 53: ('company', 'ingenieria-promocional', 'promo', 'Imagen promocional con personal, planos y maquinaria'),
 54: ('company', 'identidad-promocional', 'promo', 'Composición con el logotipo y escenas de construcción'),
 55: ('machinery', 'rodillo-compactador', 'obra', 'Rodillo compactador operando sobre el terreno'),
 56: ('company', 'colado-malla-referencia', 'ref', 'Vertido de concreto sobre una malla de acero'),
 57: ('projects', 'ejecucion-losa', 'obra', 'Cuadrilla colocando y extendiendo concreto sobre el acero de una losa'),
 58: ('team', 'montaje-parrilla-acero', 'obra', 'Trabajadores colocando una parrilla de acero vertical'),
 59: ('team', 'equipo-de-obra', 'obra', 'Equipo de obra reunido en un espacio interior en proceso'),
 60: ('projects', 'colado-piso-industrial', 'obra', 'Colado de piso con concreto premezclado dentro de una nave'),
 61: ('projects', 'acondicionamiento-interior', 'obra', 'Área con cubierta metálica, perfilería y muros de concreto'),
 62: ('projects', 'construccion-muros', 'obra', 'Muros aplanados con vanos junto a una edificación industrial'),
 63: ('machinery', 'retroexcavadora-movimiento-tierras', 'obra', 'Retroexcavadora y camión preparando el terreno al atardecer'),
 64: ('projects', 'acabados-interiores', 'obra', 'Pasillo con piso modular y puertas de madera'),
 65: ('projects', 'vivienda-dos-niveles', 'obra', 'Vivienda de dos niveles con balcón, jardín y cochera cubierta'),
 66: ('projects', 'espacio-de-atencion', 'obra', 'Interior con plafón modular, iluminación y divisiones de vidrio'),
 67: ('architecture', 'promocion-residencial-render', 'promo', 'Pieza promocional con un render de viviendas en conjunto'),
 68: ('team', 'trabajos-altura-andamio', 'obra', 'Personal sobre andamios en el interior de una instalación industrial'),
}
assert len(FOTOS) == 68

def captions(page):
    out = []
    lines = page.get_text().split('\n')
    for k, l in enumerate(lines):
        m = re.match(r'^(\d\d)\s+[^/\s]\s+(.*)$', l.strip())  # «NN · Titulo»; el encabezado «NN / ...» no cuenta
        if m: out.append((int(m.group(1)), m.group(2).strip(), lines[k + 1].strip() if k + 1 < len(lines) else ''))
    return out

# Mejora solo para los WebP (los originales quedan intactos). Clasica y determinista: mide cada foto y corrige
# solo lo necesario, sin IA ni reescalado hacia arriba, sin tocar contenido.
# 1. Balance de blancos: gray-world al 35 %, solo si el tinte es claro (6-20 %; mas fuerte suele ser luz real,
#    p. ej. un atardecer) y con ganancia por canal limitada a +-6 %.
# 2. Niveles: auto-levels por percentiles 0.5/99.5 de luminancia mezclado al 50 %, solo si el rango no llega a 4/250.
# 3. Medios tonos: gamma suave (>=0.88) solo para fotos oscuras (luminancia media < 0.42).
# 4. Contraste +4 % solo si la desviacion de luminancia es baja (< 52); saturacion hasta +9 % solo si la foto esta apagada.
# 5. Ruido: si el ruido estimado (MAD del residuo de un filtro de mediana) pasa de 2.5, mediana 3x3 mezclada al 40 %.
# 6. Nitidez DESPUES de reducir: mascara de enfoque moderada con umbral, para no realzar ruido ni bloques JPEG.
def mejorar(im):
    a = np.asarray(im, np.float32)
    m = a.reshape(-1, 3).mean(0)
    tinte = np.abs(m / m.mean() - 1).max()
    if 0.06 < tinte < 0.20: a = a * np.clip(1 + 0.35 * (m.mean() / m - 1), 0.94, 1.06)
    y = a @ np.float32([0.299, 0.587, 0.114])
    lo, hi = np.percentile(y, (0.5, 99.5))
    if (lo > 4 or hi < 250) and hi - lo > 40: a = 0.5 * a + 0.5 * (a - lo) * 255 / (hi - lo)
    a = np.clip(a, 0, 255)
    media = (a @ np.float32([0.299, 0.587, 0.114])).mean() / 255
    if media < 0.42: a = 255 * (a / 255) ** max(0.88, np.log(0.45) / np.log(media))
    im = Image.fromarray(a.round().astype(np.uint8))
    g = np.asarray(im.convert('L'), np.float32)
    if g.std() < 52: im = ImageEnhance.Contrast(im).enhance(1.04)
    sat = np.asarray(im.convert('HSV'))[..., 1].mean() / 255
    if sat < 0.30: im = ImageEnhance.Color(im).enhance(1 + min(0.09, (0.30 - sat) * 0.6))
    med = im.filter(ImageFilter.MedianFilter(3))
    ruido = 1.4826 * np.median(np.abs(g - np.asarray(med.convert('L'), np.float32)))
    if ruido > 2.5: im = Image.blend(im, med, 0.4)
    return im, ruido

def main(pdf):
    doc, cat = pymupdf.open(pdf), []
    for page in doc:
        imgs = sorted(page.get_image_info(xrefs=True), key=lambda i: i['bbox'][1])
        caps = captions(page)
        assert len(imgs) == len(caps), f'pagina {page.number + 1}: {len(imgs)} fotos y {len(caps)} pies'
        for info, (n, titulo, desc) in zip(imgs, caps):
            carpeta, slug, origen, alt = FOTOS[n]
            raw = doc.extract_image(info['xref'])
            base = f'{n:02d}-{slug}'
            os.makedirs(os.path.join(RAIZ, 'assets/images', carpeta, 'original'), exist_ok=True)
            orig = os.path.join(RAIZ, 'assets/images', carpeta, 'original', f"{base}.{'jpg' if raw['ext'] == 'jpeg' else raw['ext']}")
            open(orig, 'wb').write(raw['image'])  # bytes del archivo incrustado, sin tocar
            # si hay una version escalada con IA (Canva, 4x) en <carpeta>/ia/, las versiones web salen de ella (misma mejora de color, sin enfoque extra)
            ia = os.path.join(RAIZ, 'assets/images', carpeta, 'ia', base + '.jpg')
            escalada = os.path.exists(ia)
            im = Image.open(ia if escalada else orig).convert('RGB')
            mej, ruido = mejorar(im)
            for ancho, calidad in ((800, 76), (1600, 80)):
                v = mej.copy()
                if v.width > ancho: v = v.resize((ancho, round(v.height * ancho / v.width)), Image.LANCZOS)  # nunca hacia arriba
                escala = v.width / im.width
                if not escalada: v = v.filter(ImageFilter.UnsharpMask(radius=0.8 if escala < 0.6 else 1.0, percent=45 if escala < 0.99 else 30, threshold=4 if ruido > 2.5 else 3))
                v.save(os.path.join(RAIZ, 'assets/images', carpeta, f'{base}-{ancho}.webp'), 'WEBP', quality=calidad, method=6)
            cat.append({'n': n, 'carpeta': carpeta, 'archivo': base, 'origen': origen, 'titulo': titulo, 'pie': desc, 'alt': alt, 'w': im.width, 'h': im.height, **({'ia': True} if escalada else {})})
    assert len(cat) == 68 and len({c['n'] for c in cat}) == 68
    cat.sort(key=lambda c: c['n'])
    json.dump(cat, open(os.path.join(RAIZ, 'src/catalogo.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(len(cat), 'fotos:', {o: sum(c['origen'] == o for c in cat) for o in ('obra', 'promo', 'ref')})

if __name__ == '__main__':
    main(sys.argv[1])
