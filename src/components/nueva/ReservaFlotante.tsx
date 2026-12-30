import { useEffect, useState } from "react";
import { VALORACION_WHATSAPP_URL } from "../../data/valoracion";

/** ¿Está ya la reserva de la propia página a la vista (portada o valoración), o se ve el pie? */
export function useReservaPropia() {
  const [propia, setPropia] = useState(true);
  useEffect(() => {
    const dentro = new Set<Element>();
    const io = new IntersectionObserver((entradas) => {
      for (const e of entradas) dentro[e.isIntersecting ? "add" : "delete"](e.target);
      setPropia(dentro.size > 0);
    });
    document.querySelectorAll("[data-reserva], .pi").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return propia;
}

/* Una sola reserva a la vista: la de la página, la de la cabecera o esta. Nunca dos a la vez en el móvil */
export default function ReservaFlotante({ visible }: { visible: boolean }) {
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
