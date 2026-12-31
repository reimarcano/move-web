import { useEffect, useRef, useState } from "react";
import Portada from "../components/nueva/Portada";
import Diferencias from "../components/nueva/Diferencias";
import PrimeraVez from "../components/PrimeraVez";
import Resenas from "../components/nueva/Resenas";
import Tarifas from "../components/nueva/Tarifas";
import Preguntas from "../components/nueva/Preguntas";
import Ubicacion from "../components/nueva/Ubicacion";
import { useAnclas } from "../components/nueva/useAnclas";
import { useCursivas } from "../components/nueva/useCursivas";
import "../components/nueva/nueva.css";

let primeraCarga = true;

/* La home. Se compila con VITE_HOME=nueva (ver vite.config.ts); sin ella sale la anterior, Home.tsx.
   Qué es → por qué es distinto → cómo se empieza → quién lo cuenta → cuánto cuesta → dudas → dónde.
   La filosofía va con Génesis, en Nuestro estudio. */
export default function HomeNueva() {
  const raiz = useRef<HTMLDivElement>(null);
  const [aplaza] = useState(() => primeraCarga);
  useAnclas();
  useCursivas(raiz);

  /* En la primera carga el navegador pinta la portada sin colocar antes lo que está lejos (nueva.css).
     Después se coloca el resto por tramos, en sus ratos libres; de golpe si alguien ya va hacia abajo */
  useEffect(() => {
    primeraCarga = false;
    if (!aplaza) return;
    const home = raiz.current!;
    const pendientes = [...home.children].slice(2) as HTMLElement[];
    const coloca = () => {
      pendientes.shift()?.style.setProperty("content-visibility", "visible");
      if (!pendientes.length) home.removeAttribute("data-aplaza");
    };
    const todo = () => { while (pendientes.length) coloca(); };
    const alPulsar = (e: MouseEvent) => (e.target as Element).closest?.('a[href*="#"]') && todo();
    if (window.location.hash || window.scrollY > 0) todo();
    /* Con un ancla (/#tarifas), a su sitio ahora que todo tiene su altura */
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
    let reloj = 0;
    const sigue = () => {
      if (!pendientes.length) return;
      coloca();
      reloj = window.setTimeout(sigue, 120);
    };
    reloj = window.setTimeout(sigue, 600);
    document.addEventListener("click", alPulsar, true);
    return () => {
      clearTimeout(reloj);
      document.removeEventListener("click", alPulsar, true);
    };
  }, [aplaza]);

  return (
    <div ref={raiz} className="w-full inicio nueva" data-aplaza={aplaza || undefined}>
      <Portada />
      <Diferencias />
      <div data-bloque="valoracion">
        <PrimeraVez />
      </div>
      <Resenas />
      <Tarifas />
      <Preguntas />
      <Ubicacion />
    </div>
  );
}
