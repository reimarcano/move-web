import { useEffect } from "react";

/* Los enlaces a un apartado (#primera-vez) llegan siempre. El desplazamiento suave es del navegador y
   cualquiera lo corta: al encenderse el 3D, por ejemplo, ScrollTrigger recoloca la página. Si se queda
   a medias, se retoma; si quien visita mueve la página, manda quien visita. */

const CADA = 120; // ms entre miradas
const QUIETA = 3; // miradas seguidas sin moverse: ya no va a ninguna parte
const GESTOS = ["wheel", "touchstart", "keydown", "mousedown"] as const;

export function useAnclas() {
  useEffect(() => {
    let reloj = 0;
    const suelta = () => clearInterval(reloj);

    const alPulsar = (e: MouseEvent) => {
      const enlace = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]');
      const destino = enlace && document.getElementById(enlace.hash.slice(1));
      if (!destino) return;
      suelta();
      const margen = parseFloat(getComputedStyle(destino).scrollMarginTop) || 0;
      let [antes, quieta, intentos] = [-1, 0, 0];
      reloj = window.setInterval(() => {
        quieta = window.scrollY === antes ? quieta + 1 : 0;
        antes = window.scrollY;
        if (quieta < QUIETA) return;
        const falta = Math.abs(destino.getBoundingClientRect().top - margen) > 4;
        const alFinal = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
        if (!falta || alFinal || ++intentos > 3) return suelta();
        quieta = 0;
        destino.scrollIntoView();
      }, CADA);
    };

    document.addEventListener("click", alPulsar);
    for (const gesto of GESTOS) window.addEventListener(gesto, suelta, { passive: true });
    return () => {
      suelta();
      document.removeEventListener("click", alPulsar);
      for (const gesto of GESTOS) window.removeEventListener(gesto, suelta);
    };
  }, []);
}
