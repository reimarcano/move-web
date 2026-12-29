import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { PERFILES } from "../data/clases";

/* ────────────────────────────────────────────
   Las actividades: once fotos en una sola pantalla. Al pasar el cursor (o al tocar, o con
   Intro) una se abre y dice qué trabaja el Pilates en ese caso; siempre hay una abierta.
   En el móvil las franjas van una debajo de otra.
   Las fotos no cambian de tamaño al abrirse: solo se ve más o menos de ellas (index.css).
   ──────────────────────────────────────────── */

const ESPERA = 40; // ms: cruzar la pantalla con el cursor no abre todo lo que pisa
const CABECERA = 64;

export default function Actividades({ alEmpezar }: { alEmpezar: (evento: MouseEvent) => void }) {
  const [abierta, setAbierta] = useState(0);
  const lista = useRef<HTMLUListElement>(null);
  const reloj = useRef(0);
  const sobre = useRef(-1); // la franja que tiene el cursor encima

  const olvidar = () => {
    clearTimeout(reloj.current);
    sobre.current = -1;
  };
  useEffect(() => olvidar, []);

  /* En el móvil el acordeón llega hasta abajo: mientras está ahí, el botón de WhatsApp no lo tapa (index.css) */
  useEffect(() => {
    const { dataset } = document.documentElement;
    const vigia = new IntersectionObserver(([{ isIntersecting }]) => {
      if (isIntersecting) dataset.acordeon = "";
      else delete dataset.acordeon;
    }, { rootMargin: "-85% 0px 0px 0px" });
    vigia.observe(lista.current!);
    /* Las fotos se traen y se preparan dos pantallas antes: al llegar ya están */
    const adelanto = new IntersectionObserver(([{ isIntersecting }]) => {
      if (!isIntersecting) return;
      adelanto.disconnect();
      lista.current?.querySelectorAll("img").forEach((foto) => {
        foto.loading = "eager";
        void foto.decode().catch(() => {});
      });
    }, { rootMargin: "200% 0px" });
    adelanto.observe(lista.current!);
    return () => {
      vigia.disconnect();
      adelanto.disconnect();
      delete dataset.acordeon;
    };
  }, []);

  /* También al moverse por dentro: vale aunque el cursor ya estuviera encima al llegar a la sección */
  const alPasar = (evento: PointerEvent, i: number) => {
    if (evento.pointerType === "touch" || sobre.current === i) return;
    clearTimeout(reloj.current);
    sobre.current = i;
    reloj.current = window.setTimeout(() => setAbierta(i), ESPERA);
  };

  /* En el móvil, si la que se cierra está por encima, la que se abre sube: se deja a la vista */
  const alPulsar = (evento: MouseEvent<HTMLButtonElement>, i: number) => {
    clearTimeout(reloj.current);
    if (i === abierta) return;
    setAbierta(i);
    const marco = lista.current!;
    const franjas = [...marco.children] as HTMLElement[];
    const vieja = franjas[abierta];
    if (vieja.offsetWidth < marco.clientWidth) return; // de lado no se mueve nada
    const alto = vieja.offsetHeight;
    const crece = alto - franjas[i].offsetHeight;
    const arriba = franjas[i].getBoundingClientRect().top - (abierta < i ? crece : 0);
    if (arriba >= CABECERA && arriba + alto <= window.innerHeight) return;
    const mover = Math.max(marco.getBoundingClientRect().top, arriba - CABECERA);
    window.scrollTo({ top: window.scrollY + mover });
  };

  return (
    <ul ref={lista} className="acordeon" onPointerLeave={olvidar}>
      {PERFILES.map((perfil, i) => {
        const { foco, focoAbierta, cara } = perfil;
        return (
          <li
            key={perfil.id}
            className="actividad"
            data-abierta={i === abierta}
            onPointerEnter={(evento) => alPasar(evento, i)}
            onPointerMove={(evento) => alPasar(evento, i)}
            style={{ "--foco": foco, "--foco-abierta": focoAbierta, "--cara": cara } as CSSProperties}
          >
            <img
              src={`/assets/clases/actividad-${perfil.id}-1254.webp`}
              srcSet={`/assets/clases/actividad-${perfil.id}-700.webp 700w, /assets/clases/actividad-${perfil.id}-1254.webp 1254w`}
              sizes="(min-width: 900px) max(94vh, 44vw), max(100vw, 480px)"
              alt={perfil.alt}
              width={1254}
              height={1444}
              loading="lazy"
              decoding="async"
            />
            <h3>
              <button
                type="button"
                aria-expanded={i === abierta}
                aria-controls={`actividad-${perfil.id}`}
                onClick={(evento) => alPulsar(evento, i)}
              >
                <span>
                  {perfil.nombre}
                  {perfil.apellido && <span className="apellido">{perfil.apellido}</span>}
                </span>
              </button>
            </h3>
            <div id={`actividad-${perfil.id}`} className="actividad-copy">
              <ul>
                {perfil.trabajo.map((que) => (
                  <li key={que}>{que}</li>
                ))}
              </ul>
              <div className="actividad-pie">
                <a href="#valoracion" className="cl-enlace" onClick={alEmpezar}>Empieza por una valoración</a>
                <p>Imagen creada con IA.</p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
