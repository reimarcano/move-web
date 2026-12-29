import { useEffect, useRef, useState } from "react";

/* Extracto de vídeo mudo en bucle (scripts/clips-clases.py), a sangre de su contenedor.
   Debajo siempre está su fotograma: es lo que se ve sin JavaScript, mientras carga, en
   pausa o si el móvil no permite reproducir. El vídeo no se descarga hasta que se ve. */
export default function ClipVideo({
  nombre,
  alt,
  pausado,
  prioridad = false,
}: {
  nombre: string;
  /* Vacío cuando el texto de al lado ya dice lo mismo */
  alt: string;
  pausado: boolean;
  /* Para los de la primera pantalla: el fotograma no espera al scroll */
  prioridad?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [listo, setListo] = useState(false);
  const base = `/assets/clases/${nombre}`;

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (pausado) {
      video.pause();
      return;
    }
    // React no escribe `muted` en el HTML y sin él los móviles bloquean la reproducción
    video.muted = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        /* Arranca cuando la sección casi ha llegado: a mitad de camino daría un tirón al scroll */
        const { intersectionRatio, intersectionRect } = entry;
        if (intersectionRatio >= 0.6 || intersectionRect.height >= window.innerHeight * 0.6) void video.play().catch(() => {});
        else if (intersectionRatio < 0.15) video.pause();
      },
      { threshold: [0, 0.15, 0.3, 0.45, 0.6, 0.75] },
    );
    io.observe(video);
    return () => io.disconnect();
  }, [pausado]);

  return (
    <div className="clip">
      <img
        src={`${base}.webp`}
        alt={alt}
        width={1080}
        height={1350}
        loading={prioridad ? "eager" : "lazy"}
        decoding="async"
      />
      <video
        ref={ref}
        className={listo ? "is-listo" : undefined}
        muted
        loop
        playsInline
        preload="none"
        disablePictureInPicture
        aria-hidden="true"
        tabIndex={-1}
        onPlaying={() => setListo(true)}
      >
        {/* En el móvil, la versión ligera; en pantallas grandes, toda la definición del original */}
        <source src={`${base}-movil.mp4`} type="video/mp4" media="(max-width: 899px)" />
        <source src={`${base}.mp4`} type="video/mp4" />
      </video>
    </div>
  );
}
