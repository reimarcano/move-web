"""Personas de la página de Clases: pasa los PNG ya recortados de la carpeta
«07. Pilates deportistas» a webp con transparencia en public/assets/clases/.

  pip install pillow
  python scripts/recortes-clases.py "<carpeta 07. Pilates deportistas>"

Son imágenes creadas con IA (lo dicen sus metadatos y lo avisa la página).
"""
import glob
import os
import sys

from PIL import Image

SALIDA = os.path.join(os.path.dirname(__file__), "..", "public", "assets", "clases")
ALTO = 1400

# nombre en la web: principio del nombre del original
PERSONAS = {
    "running": "Corredora",
    "ciclo": "Ciclista",
    "padel": "Volea",
    "tenis": "Rev",
    "golf": "Golfista",
    "oficina": "Hombre trabajando",
    "senior": "Trío",
    "embarazo": "Retrato frontal",
}


def limpia(a):
    # Fuera la neblina del recorte; el cuerpo, opaco del todo
    return max(0, min(255, round((a - 40) * 255 / 200)))


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    for nombre, inicio in PERSONAS.items():
        im = Image.open(glob.glob(os.path.join(glob.escape(sys.argv[1]), f"{inicio}*.png"))[0]).convert("RGBA")
        im.putalpha(im.getchannel("A").point(limpia))
        im = im.crop(im.getchannel("A").point(lambda a: 255 if a > 128 else 0).getbbox())
        if im.height > ALTO:
            im = im.resize((round(im.width * ALTO / im.height), ALTO), Image.LANCZOS)
        destino = os.path.join(SALIDA, f"recorte-{nombre}.webp")
        im.save(destino, quality=86, alpha_quality=90, method=6)
        print(nombre, im.size, os.path.getsize(destino) // 1024, "KB")
