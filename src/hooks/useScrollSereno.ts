import { useEffect } from "react";
import { crearEncaje } from "../lib/encaje";
import { perseguir } from "../lib/inercia";

/* Scroll sereno: con rueda o trackpad cada gesto avanza algo menos y llega con inercia
   suave, para recorrer la web sin prisa. No toca el táctil (el dedo manda), ni el
   teclado, ni la barra de desplazamiento; con movimiento reducido no hace nada.
   Si la página tiene una sección con [data-encaja], se para en ella (lib/encaje.ts). */

const STEP = 0.72; // fracción del desplazamiento de cada gesto de rueda
const PESO = 0.19; // segundos que tarda, más o menos, en llegar al destino (más alto = más calma)
const SILENCIO = 130; // ms sin rueda: se ha soltado
const MAX_AHEAD = 1.5; // el destino nunca se aleja más de 1,5 pantallas de donde estás

/* ¿La rueda actúa sobre algo con scroll propio (menú, panel, modal) que aún puede moverse? */
function insideScrollable(node: EventTarget | null, deltaY: number) {
  if (!(node instanceof Element)) return false;
  for (let el: Element | null = node; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    const { overflowY } = getComputedStyle(el);
    if ((overflowY === "auto" || overflowY === "scroll") && el.scrollHeight > el.clientHeight) {
      const canMove = deltaY > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight : el.scrollTop > 0;
      if (canMove) return true;
    }
  }
  return false;
}

export function useScrollSereno() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const pagina = { va: 0, veloz: 0 };
    let target = 0;
    let last = 0; // última posición que fijamos nosotros
    let antes = 0;
    let paso = 0; // milisegundos que avanza cada fotograma
    let raf = 0;
    let silencio = 0;
    const encaje = crearEncaje();

    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    // un gesto nuevo parte de donde estás, y de cero
    const partir = () => {
      target = pagina.va = last = window.scrollY;
      pagina.veloz = 0;
      antes = performance.now();
      paso = 16;
    };

    const frame = (ahora: number) => {
      // Si algo ajeno ha movido la página (teclado, barra, enlace), cedemos
      if (Math.abs(window.scrollY - last) > 2) {
        stop();
        return;
      }
      // Si el navegador se atasca un instante, se retoma el paso que llevaba en vez de
      // recuperar el tiempo perdido con un salto
      paso = Math.min(Math.max(ahora - antes, 4), paso * 1.5);
      perseguir(pagina, target, PESO, paso);
      antes = ahora;
      const quieta = Math.abs(target - pagina.va) < 0.5 && Math.abs(pagina.veloz) < 12;
      if (quieta) pagina.va = target;
      window.scrollTo({ top: pagina.va, behavior: "instant" });
      last = window.scrollY;
      raf = quieta ? 0 : requestAnimationFrame(frame);
    };

    const onWheel = (event: WheelEvent) => {
      // Zoom, gestos horizontales o zonas con su propio scroll siguen siendo nativos
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      // Con un visor o un menú abierto (scroll bloqueado) la página no se mueve
      if (document.body.style.overflow === "hidden") return;
      if (insideScrollable(event.target, event.deltaY)) return;

      event.preventDefault();
      const y = window.scrollY;
      const viaja = raf !== 0;
      if (!viaja) partir();
      // Al cambiar de sentido se olvida lo que quedaba por recorrer: frena y vuelve
      if ((target - pagina.va) * event.deltaY < 0) target = pagina.va;

      const unit = event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? window.innerHeight : 1;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const reach = window.innerHeight * MAX_AHEAD;
      const avance = event.deltaY * unit;
      const next = Math.min(Math.max(target + avance * STEP, y - reach, 0), y + reach, max);
      const hasta = encaje.ajustar(event.timeStamp, avance, target, next, viaja);
      if (hasta === null) return;
      target = hasta;
      if (!raf) raf = requestAnimationFrame(frame);

      clearTimeout(silencio);
      silencio = window.setTimeout(soltar, SILENCIO);
    };

    const soltar = () => {
      if (Math.abs(window.scrollY - last) > 2) return; // otro ha movido la página
      const fin = encaje.soltar(target);
      if (fin === target) return;
      if (!raf) partir();
      target = fin;
      if (!raf) raf = requestAnimationFrame(frame);
    };

    window.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      stop();
      clearTimeout(silencio);
      window.removeEventListener("wheel", onWheel);
    };
  }, []);
}
