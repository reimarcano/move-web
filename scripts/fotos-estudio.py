"""Prepara para la web las fotos 10 y 11 de Nuestro estudio (ventanal y eucalipto).

Uso:  python scripts/fotos-estudio.py <carpeta con ventanal.jpg y eucalipto.jpg>
Necesita `pip install pillow`.
"""
import os
import sys

from PIL import Image

SALIDA = os.path.join(os.path.dirname(__file__), "..", "public", "assets")
FOTOS = {"10": "ventanal", "11": "eucalipto"}  # número en la web: original
VERSIONES = {"-900": (900, 80), "": (1500, 80)}  # sufijo: (ancho, calidad)

if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    for numero, nombre in FOTOS.items():
        imagen = Image.open(os.path.join(sys.argv[1], f"{nombre}.jpg")).convert("RGB")
        for sufijo, (ancho, calidad) in VERSIONES.items():
            ancho = min(ancho, imagen.width)
            alto = round(ancho * imagen.height / imagen.width)
            destino = os.path.join(SALIDA, f"{numero}-move-pilates-pozuelo{sufijo}.webp")
            imagen.resize((ancho, alto), Image.LANCZOS).save(destino, quality=calidad, method=6)
