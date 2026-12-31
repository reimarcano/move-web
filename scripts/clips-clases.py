"""Extractos de vídeo de la página de Clases.

Saca de los originales (verticales, 50 fps) bucles mudos de unos segundos y su póster.
El final de cada extracto se funde con su principio, así el bucle no salta.

Uso:  python scripts/clips-clases.py "<carpeta con los .MP4 originales>" [nombre…]
Necesita ffmpeg en el PATH o `pip install imageio-ffmpeg`.

«llegada» (bloque de valoración de la home) no sale de aquí: es un reel ya montado, de 1080 × 1920
y 25 fps, sin recortar y con el mismo fundido de 0,5 s entre el final y el principio.
"""
import os
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

SALIDA = os.path.join(os.path.dirname(__file__), "..", "public", "assets", "clases")
FUNDIDO = 0.5

# nombre: (original, segundo inicial, duración, recorte 4:5 "w:h:x:y" en píxeles del original)
# Los originales son de 1080 × 1920: se recorta sin ampliar, que es toda la calidad que tienen.
CLIPS = {
    "grupo": ("C0638", 0.6, 4.4, "1080:1350:0:445"),  # cuatro alumnas
    # Una alumna abre y cierra los brazos: de una pausa a la otra
    "privada": ("C0640", 5.9, 3.2, "1080:1350:0:500"),
}
# Estos van y vuelven (el gesto es el mismo en los dos sentidos): el bucle no tiene corte
IDA_Y_VUELTA = {"privada"}
# sufijo: (escala, imágenes por segundo, compresión: menos es mejor). La pequeña es para móviles
VERSIONES = {"": ("iw:ih", 50, 21), "-movil": ("720:900", 25, 25)}


def ffmpeg():
    encontrado = shutil.which("ffmpeg")
    if encontrado:
        return encontrado
    import imageio_ffmpeg

    return imageio_ffmpeg.get_ffmpeg_exe()


def generar(origen, exe, nombre, sufijo):
    fuente, inicio, duracion, recorte = CLIPS[nombre]
    escala, fps, crf = VERSIONES[sufijo]
    base = f"crop={recorte},fps={fps},scale={escala}:flags=lanczos,setsar=1,format=yuv420p"
    # [cuerpo] va del fundido al final; [cabeza] es el principio, que entra fundiéndose
    filtro = (
        f"[0:v]{base},split[a][b];"
        f"[a]trim=start={FUNDIDO},setpts=PTS-STARTPTS[cuerpo];"
        f"[b]trim=end={FUNDIDO},setpts=PTS-STARTPTS[cabeza];"
        f"[cuerpo][cabeza]xfade=transition=fade:duration={FUNDIDO}:offset={duracion - FUNDIDO:.2f},format=yuv420p[v]"
    )
    if nombre in IDA_Y_VUELTA:
        filtro = (
            f"[0:v]{base},trim=end={duracion},setpts=PTS-STARTPTS,split[a][b];"
            f"[b]reverse,trim=start_frame=1,setpts=PTS-STARTPTS[vuelta];[a][vuelta]concat=n=2:v=1[v]"
        )
    mp4 = os.path.join(SALIDA, f"{nombre}{sufijo}.mp4")
    subprocess.run(
        [exe, "-y", "-v", "error", "-ss", str(inicio), "-t", str(duracion + FUNDIDO), "-i", os.path.join(origen, f"{fuente}.MP4"),
         "-filter_complex", filtro, "-map", "[v]", "-an", "-c:v", "libx264", "-preset", "medium", "-crf", str(crf),
         "-profile:v", "high", "-threads", "3", "-map_metadata", "-1", "-movflags", "+faststart", mp4],
        check=True, timeout=110,
    )
    linea = f"{nombre}{sufijo}: {os.path.getsize(mp4) // 1024} KB"
    if not sufijo:
        poster = mp4.replace(".mp4", ".webp")
        subprocess.run([exe, "-y", "-v", "error", "-i", mp4, "-frames:v", "1", "-c:v", "libwebp", "-quality", "86", poster], check=True, timeout=60)
        linea += f" · póster {os.path.getsize(poster) // 1024} KB"
    return linea


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    os.makedirs(SALIDA, exist_ok=True)
    ejecutable = ffmpeg()
    nombres = sys.argv[2:] or list(CLIPS)
    tareas = [(nombre, sufijo) for nombre in nombres for sufijo in VERSIONES]
    with ThreadPoolExecutor(2) as grupo:
        for linea in grupo.map(lambda t: generar(sys.argv[1], ejecutable, *t), tareas):
            print(linea)
