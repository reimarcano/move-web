"""Fotos del acordeón de Clases: pasa las cuadradas (1:1) de la carpeta
«07. Pilates deportistas» a webp en public/assets/clases/.

  pip install pillow numpy
  python scripts/actividades-clases.py "<carpeta 07. Pilates deportistas>"

Se alarga el fondo por arriba para que el nombre de la actividad no pise a nadie.
Son imágenes creadas con IA (lo avisa la página).
"""
import glob
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

SALIDA = os.path.join(os.path.dirname(__file__), "..", "public", "assets", "clases")
AIRE = 190  # píxeles de fondo que se añaden arriba
ANCHOS = (1254, 700)

# nombre en la web: patrón del nombre del original
ACTIVIDADES = {
    "running": "Corredora*sprint*",
    "ciclo": "Ciclista*acci*",
    "padel": "Volea*estudio*",
    "tenis": "Tenista*",
    "golf": "Golfista*final del swing-2*",
    "fuerza": "Hombre*kettlebell*",
    "oficina": "Profesional*",
    "senior": "Tres mayores*",
    "embarazo": "Mujer embarazada*mara-6*",
    "postparto": "Abrazo tierno*",
    "menopausia": "Retrato sereno*",
}


def alargar(foto):
    """Continúa el fondo hacia arriba con el color de la primera franja y su mismo grano."""
    ancho = foto.width
    datos = np.asarray(foto, dtype=np.float32)
    franja = datos[:5].mean(axis=0)
    suave = np.stack([np.convolve(np.pad(franja[:, c], 60, mode="edge"), np.ones(121) / 121, "valid") for c in range(3)], axis=1)
    # la primera fila enlaza con la foto; hacia arriba se va quedando solo el color suave
    peso = np.linspace(0, 1, 40)[:, None, None]
    aire = np.repeat(suave[None], AIRE, axis=0)
    aire[-40:] = suave * peso[::-1] + franja * (1 - peso[::-1])
    aire += np.random.default_rng(1).normal(0, 1.1, (AIRE, ancho, 1))
    return Image.fromarray(np.vstack([aire, datos]).clip(0, 255).astype(np.uint8))


def main(carpeta):
    for nombre, patron in ACTIVIDADES.items():
        hallados = glob.glob(os.path.join(carpeta, patron + ".png"))
        if len(hallados) != 1:
            sys.exit(f"{nombre}: esperaba un archivo y hay {len(hallados)}")
        foto = alargar(Image.open(hallados[0]).convert("RGB"))
        for ancho in ANCHOS:
            copia = foto if ancho == foto.width else foto.resize((ancho, round(foto.height * ancho / foto.width)), Image.LANCZOS)
            if ancho != foto.width:
                copia = copia.filter(ImageFilter.UnsharpMask(0.6, 40, 2))
            ruta = os.path.join(SALIDA, f"actividad-{nombre}-{ancho}.webp")
            copia.save(ruta, quality=80, method=6)
            print(f"{os.path.basename(ruta)}  {copia.size}  {os.path.getsize(ruta) // 1024} KB")


if __name__ == "__main__":
    main(sys.argv[1])
