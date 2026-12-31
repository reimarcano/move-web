import { useEffect, useRef, useState } from "react";

/* Vídeo mudo en bucle (scripts/clips-clases.py), a sangre de su contenedor.
   Debajo siempre está su fotograma: es lo que se ve sin JavaScript, mientras carga, en
   pausa o si el móvil no permite reproducir. El vídeo no se descarga hasta que se ve. */
export default function ClipVideo({
  nombre,
  alt,
  pausado,
  prioridad = false,
  alto = 1350,
  enReposo = false,
}: {
  nombre: string;
  /* Vacío cuando el texto de al lado ya dice lo mismo */
  alt: string;
  pausado: boolean;
  /* Para los de la primera pantalla: el fotograma no espera al scroll */
  prioridad?: boolean;
  /* Alto del fotograma para 1080 de ancho */
  alto?: number;
  /* Para páginas de scroll libre: arranca al detenerse, porque ponerse en marcha a media bajada da un tirón */
  enReposo?: boolean;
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
    let dentro = false;
    let reposo = 0;
    const arranca = () => {
      if (dentro) void video.play().catch(() => {});
    };
    const alMoverse = () => {
      if (!dentro || !video.paused) return;
      window.clearTimeout(reposo);
      reposo = window.setTimeout(arranca, 160);
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        /* Arranca cuando la sección casi ha llegado: a mitad de camino daría un tirón al scroll */
        const { intersectionRatio, intersectionRect } = entry;
        if (intersectionRatio >= 0.6 || intersectionRect.height >= window.innerHeight * 0.6) {
          dentro = true;
          if (enReposo) alMoverse();
          else arranca();
        } else if (intersectionRatio < 0.15) {
          dentro = false;
          video.pause();
        }
      },
      { threshold: [0, 0.15, 0.3, 0.45, 0.6, 0.75] },
    );
    io.observe(video);
    if (enReposo) window.addEventListener("scroll", alMoverse, { passive: true });
    return () => {
      io.disconnect();
      window.clearTimeout(reposo);
      window.removeEventListener("scroll", alMoverse);
    };
  }, [pausado, enReposo]);

  return (
    <div className="clip">
      <img
        src={`${base}.webp`}
        alt={alt}
        width={1080}
        height={alto}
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
