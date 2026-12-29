import { useRef, type CSSProperties } from "react";
import { m as motion, useInView, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useMediaQuery, usePrefersReducedMotion } from "../hooks/useMediaQuery";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "../data/instagram";
import type { Foto } from "../data/eventos";

/* ────────────────────────────────────────────
   Galería en barrido (Nuestro estudio)
   Una escena fija a pantalla completa. Con el scroll, cada hoja de fotos verticales entra
   por la derecha y barre a la anterior; como los titulares ocupan el mismo sitio, una frase
   se convierte en la siguiente justo en el borde. Nada más se mueve.
   Entre barrido y barrido cada hoja descansa un momento.
   Cada hoja es una parada del recorrido de la página (useRecorrido).
   Con movimiento reducido son hojas una debajo de otra.
   ──────────────────────────────────────────── */

const DESCANSO = 0.18; // parte de cada tramo de scroll en la que nada se mueve
const MUELLE = { stiffness: 230, damping: 40, mass: 0.6, restDelta: 0.0001 };

type Hoja = { titulo: string; enfasis: string; fotos: Foto[] };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

const grande = (src: string) =>
  src.endsWith("-900.webp") ? `${src} 900w, ${src.replace("-900.webp", ".webp")} 1700w` : undefined;

function HojaBarrido({
  hoja,
  index,
  posicion,
  isStatic,
  cargar,
  esMovil,
  esUltima,
}: {
  hoja: Hoja;
  index: number;
  posicion: MotionValue<number>; // en hojas: 0 la primera, 1 la segunda…
  isStatic: boolean;
  cargar: boolean;
  esMovil: boolean;
  esUltima: boolean;
}) {
  const abierta = useTransform(posicion, (v) =>
    index === 0 ? 1 : clamp01((v - (index - 1) - DESCANSO / 2) / (1 - DESCANSO)),
  );
  const clipPath = useTransform(abierta, (t) => `inset(0 0 0 ${((1 - t) * 100).toFixed(3)}%)`);
  /* Sin abrir, el enlace no debe recibir el foco del teclado */
  const visibility = useTransform(abierta, (t) => (t > 0.5 ? "visible" : "hidden"));
  const Titulo = index === 0 ? "h2" : "h3";
  const centro = Math.floor(hoja.fotos.length / 2);

  return (
    <motion.div className="barrido__hoja" style={isStatic || index === 0 ? undefined : { clipPath }}>
      {hoja.fotos.map((foto, i) =>
        esMovil && i !== centro ? null : (
          <div key={foto.src} className={`barrido__foto${i === centro ? " barrido__foto--movil" : ""}`}>
            <img
              src={foto.src}
              srcSet={grande(foto.src)}
              sizes="(max-width: 767px) 100vw, 34vw"
              alt={foto.alt}
              loading={cargar ? "eager" : "lazy"}
              decoding="async"
              draggable={false}
            />
          </div>
        ),
      )}
      <span className="barrido__velo" aria-hidden="true" />
      <div className="barrido__texto">
        <Titulo id={index === 0 ? "galeria-titulo" : undefined} className="barrido__titulo">
          {hoja.titulo} <em>{hoja.enfasis}</em>
        </Titulo>
        {esUltima && (
          <motion.a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noreferrer"
            className="barrido__enlace"
            style={isStatic ? undefined : { visibility }}
          >
            @{INSTAGRAM_HANDLE}
          </motion.a>
        )}
      </div>
    </motion.div>
  );
}

export default function GaleriaBarrido({ hojas }: { hojas: Hoja[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const isStatic = usePrefersReducedMotion() === true;
  const esMovil = useMediaQuery("(max-width: 767px)") === true;
  /* Al acercarse se piden todas: las hojas sin abrir no cuentan como visibles para `lazy` */
  const cargar = useInView(sectionRef, { margin: "150% 0px", once: true });
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const suave = useSpring(scrollYProgress, MUELLE);
  const posicion = useTransform(suave, (v) => v * (hojas.length - 1));

  return (
    <section
      ref={sectionRef}
      className={`barrido${isStatic ? " barrido--static" : ""}`}
      style={{ "--hojas": hojas.length } as CSSProperties}
      aria-labelledby="galeria-titulo"
    >
      {hojas.map((hoja, i) => (
        <span
          key={hoja.enfasis}
          data-parada
          className="barrido__parada"
          style={{ top: `calc(${i} * var(--por-hoja))` }}
          aria-hidden="true"
        />
      ))}
      <div className="barrido__stage">
        {hojas.map((hoja, i) => (
          <HojaBarrido
            key={hoja.enfasis}
            hoja={hoja}
            index={i}
            posicion={posicion}
            isStatic={isStatic}
            cargar={cargar}
            esMovil={esMovil}
            esUltima={i === hojas.length - 1}
          />
        ))}
      </div>
    </section>
  );
}
