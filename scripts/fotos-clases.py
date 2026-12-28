"""Fotos sin recortar de la página de Clases, en webp.

Uso:  python scripts/fotos-clases.py "<carpeta con las MOVE_DSC*.jpg originales>"
Necesita `pip install pillow`.
"""
import os
import sys

from PIL import Image, ImageOps

SALIDA = os.path.join(os.path.dirname(__file__), "..", "public", "assets", "clases")

# nombre: (foto, encuadre izq/arr/der/aba en proporción, anchos de salida)
FOTOS = {
    # La plancha: el cuerpo es la línea en la que se convierte la foto al hacer scroll
    "apertura": ("05128", (0, 0, 1, 1), (1100, 2200)),
    "valoracion": ("05770", (0, 0.25, 1, 0.95), (900, 1700)),
}

for nombre, (foto, caja, anchos) in FOTOS.items():
    imagen = Image.open(os.path.join(sys.argv[1], f"MOVE_DSC{foto}.jpg"))
    imagen.draft("RGB", (3000, 3000))
    imagen = ImageOps.exif_transpose(imagen).convert("RGB")
    w, h = imagen.size
    imagen = imagen.crop((int(caja[0] * w), int(caja[1] * h), int(caja[2] * w), int(caja[3] * h)))
    for ancho in anchos:
        final = f"{nombre}-{ancho}" if len(anchos) > 1 else nombre
        destino = os.path.join(SALIDA, f"{final}.webp")
        imagen.resize((ancho, round(ancho * imagen.height / imagen.width)), Image.LANCZOS).save(destino, quality=82, method=6)
        print(final, ancho, round(ancho * imagen.height / imagen.width), os.path.getsize(destino) // 1024, "KB")
