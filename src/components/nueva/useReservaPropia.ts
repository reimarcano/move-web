import { useEffect, useState } from "react";

/** ¿Se ve ya el botón de reserva de la propia página, los pasos que llevan a él, o el pie?
    Entonces la cabecera del móvil no enseña el suyo: nunca dos a la vez */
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
