import { useEffect, useRef, useState } from "react";

const OBJETIVOS = ["fuerza.", "equilibrio.", "movilidad.", "el tuyo."];
const ULTIMO = OBJETIVOS.length - 1;
/* En ms */
const ESCRIBE = 80; // por letra
const BORRA = 40; // por letra
const LEE = 1300; // con la palabra entera
const RESPIRA = 250; // antes de la palabra siguiente

const FINAL = { cual: ULTIMO, letras: OBJETIVOS[ULTIMO].length, borra: false };

/* "Cada cuerpo tiene un objetivo": la palabra en cursiva se escribe y se borra hasta llegar a
   "el tuyo"; entonces sale la segunda línea. Pasa una sola vez y solo mientras se ve.
   Sin JavaScript o con movimiento reducido se lee ya la frase final. */
export default function FraseObjetivo({ id, className }: { id: string; className?: string }) {
  const palabra = useRef<HTMLSpanElement>(null);
  const [{ cual, letras, borra }, setPaso] = useState(FINAL);
  const [enMarcha, setEnMarcha] = useState(false);
  const [seVe, setSeVe] = useState(false);

  const entera = letras === OBJETIVOS[cual].length;
  const acabada = cual === ULTIMO && entera;

  useEffect(() => {
    const elemento = palabra.current;
    if (!elemento || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setPaso({ cual: 0, letras: 0, borra: false });
    setEnMarcha(true);
    const vigia = new IntersectionObserver(([{ isIntersecting }]) => setSeVe(isIntersecting), { threshold: 0.6 });
    vigia.observe(elemento);
    return () => vigia.disconnect();
  }, []);

  useEffect(() => {
    if (!seVe || acabada) return;
    let espera = ESCRIBE;
    let siguiente = { cual, letras: letras + 1, borra: false };
    if (borra && letras === 0) {
      espera = RESPIRA;
      siguiente = { cual: cual + 1, letras: 1, borra: false };
    } else if (borra || entera) {
      espera = borra ? BORRA : LEE;
      siguiente = { cual, letras: letras - 1, borra: true };
    }
    const reloj = window.setTimeout(() => setPaso(siguiente), espera);
    return () => window.clearTimeout(reloj);
  }, [seVe, acabada, cual, letras, borra, entera]);

  return (
    <h2 id={id} className={className}>
      {/* El estado va aquí dentro: .reveal escribe su clase en el h2 y React se la borraría */}
      <span className={`obj${enMarcha ? " en-marcha" : ""}${acabada ? " acabada" : ""}`}>
        <span className="obj-linea">Cada cuerpo tiene un objetivo:</span>{" "}
        <span className="sr-only">el tuyo.</span>{" "}
        <span ref={palabra} className={`obj-palabra${entera ? " entera" : ""}`} aria-hidden="true">
          {OBJETIVOS[cual].slice(0, letras)}
          <span className="obj-cursor" />
        </span>{" "}
        <span className="obj-linea obj-cierre">Descubre lo que el Pilates puede hacer por ti.</span>
      </span>
    </h2>
  );
}
