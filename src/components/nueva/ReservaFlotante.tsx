import { useEffect, useState } from "react";
import { VALORACION_WHATSAPP_URL } from "../../data/valoracion";

/** ¿Se ve ya el botón de reserva de la propia página, los pasos que llevan a él, o el pie? */
export function useReservaPropia() {
  const [propia, setPropia] = useState(true);
  useEffect(() => {
    const dentro = new Set<Element>();
    const io = new IntersectionObserver((entradas) => {
      for (const e of entradas) dentro[e.isIntersecting ? "add" : "delete"](e.target);
      setPropia(dentro.size > 0);
    });
    document.querySelectorAll("[data-reserva], .pv-steps, .pv-cta a, .pi").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return propia;
}

/** ¿Pasa ahora mismo otro botón o enlace por el rincón donde flota la reserva? Entonces se aparta */
function useEstorba() {
  const [estorba, setEstorba] = useState(false);
  useEffect(() => {
    const debajo = new Set<Element>();
    const io = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          const enElRincon = e.isIntersecting && e.boundingClientRect.right > window.innerWidth - 220;
          debajo[enElRincon ? "add" : "delete"](e.target);
        }
        setEstorba(debajo.size > 0);
      },
      { rootMargin: "-86% 0px 0px 0px" },
    );
    document.querySelectorAll(".nueva :is(.btn-primary, .btn-outline, .nv-enlace, .fq-link, .rv-full summary)").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return estorba;
}

/* Una sola reserva a la vista: la de la página, la de la cabecera o esta. Nunca dos a la vez en el móvil */
export default function ReservaFlotante({ visible: toca }: { visible: boolean }) {
  const visible = !useEstorba() && toca;
  return (
    <a
      href={VALORACION_WHATSAPP_URL}
      target="_blank"
      rel="noreferrer"
      className={`rf btn-primary${visible ? " is-visible" : ""}`}
      data-bloque="flotante"
      tabIndex={visible ? undefined : -1}
      aria-hidden={!visible}
    >
      Reserva tu valoración
    </a>
  );
}
