import { useEffect, useRef, useState } from "react";

const OBJETIVOS = ["movilidad.", "control.", "fuerza.", "equilibrio.", "bienestar."];
const ULTIMO = OBJETIVOS.length - 1;
const TURNO = 1800; // ms que le toca a cada palabra, entrada incluida

/* Cinta entre los formatos y las actividades: «Cada cuerpo tiene un objetivo:» y, debajo, una
   palabra cada vez. Entran como las cursivas de los títulos (salen de un desenfoque, index.css)
   y la última, "bienestar", se queda. Pasa una sola vez, solo mientras se ve, y no toca el scroll.
   «Descubre lo que el Pilates...» da paso a las actividades: está desde el principio, sin esperar
   a la última palabra, para que la lea también quien baja deprisa.
   Sin JavaScript, con movimiento reducido o con los vídeos en pausa se lee ya la frase final. */
export default function CintaObjetivos({ quieta }: { quieta: boolean }) {
  const cinta = useRef<HTMLElement>(null);
  const [cual, setCual] = useState(ULTIMO); // -1: todavía ninguna
  const [seVe, setSeVe] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setCual(-1);
    const vigia = new IntersectionObserver(([{ isIntersecting }]) => setSeVe(isIntersecting), { threshold: 0.6 });
    vigia.observe(cinta.current!);
    return () => vigia.disconnect();
  }, []);

  useEffect(() => {
    if (cual === ULTIMO) return;
    if (quieta) {
      setCual(ULTIMO);
      return;
    }
    if (!seVe) return;
    const reloj = window.setTimeout(() => setCual(cual + 1), cual < 0 ? 200 : TURNO);
    return () => window.clearTimeout(reloj);
  }, [cual, seVe, quieta]);

  return (
    <section
      ref={cinta}
      id="para-quien"
      className="cinta"
      data-tono="crema"
      data-bloque="para-quien"
      aria-labelledby="quien-titulo"
    >
      <h2 id="quien-titulo" className="reveal">
        Cada cuerpo tiene un objetivo:
        <span className="sr-only"> movilidad, control, fuerza, equilibrio y bienestar.</span>
      </h2>
      <p className="cinta-palabras" aria-hidden="true">
        {OBJETIVOS.map((objetivo, i) => (
          <span key={objetivo} data-esta={i === cual ? "" : undefined}>{objetivo}</span>
        ))}
      </p>
      <p className="cinta-cierre reveal reveal-delay-3">Descubre lo que el Pilates puede hacer por ti.</p>
    </section>
  );
}
