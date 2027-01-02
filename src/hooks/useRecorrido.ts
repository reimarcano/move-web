import { useCallback, useEffect, useRef, type RefObject } from "react";
import { crearPaginador } from "../lib/paginador";

/* ────────────────────────────────────────────
   Los movimientos de Clases, Precios y Nuestro estudio:

   1. La carta: la segunda sección sube sobre la apertura, que se
      hunde, igual que en la portada del Home.                         data-carta
   2. Las cartas: en pantallas grandes la página sigue a la rueda y
      se posa siempre en una sección entera (lib/paginador.ts).        data-parada
      En el móvil manda el dedo. Clases no lo usa: allí el scroll es libre.

   Devuelve `llevarA(selector)`, que lleva la página a otra sección.
   ──────────────────────────────────────────── */

const GRANDE = "(min-width: 900px) and (min-height: 600px)";
const CON_RUEDA = "(hover: hover) and (pointer: fine)";

const deslizar = (destino: HTMLElement) =>
  destino.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
  });

/* La foto retrocede (--hundida: de 0 a 1) mientras la carta sube desde el borde de abajo hasta arriba */
function hundirApertura(apertura: HTMLElement, carta: HTMLElement) {
  let raf = 0;
  let puesto = "";
  const pintar = () => {
    raf = 0;
    const avance = 1 - carta.getBoundingClientRect().top / window.innerHeight;
    const valor = Math.min(1, Math.max(0, avance)).toFixed(3);
    if (valor !== puesto) apertura.style.setProperty("--hundida", (puesto = valor));
  };
  const pedir = () => {
    raf ||= requestAnimationFrame(pintar);
  };
  pintar();
  window.addEventListener("scroll", pedir, { passive: true });
  window.addEventListener("resize", pedir);
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("scroll", pedir);
    window.removeEventListener("resize", pedir);
    apertura.style.removeProperty("--hundida");
  };
}

/* Rueda y teclado, carta a carta */
function paginar(raiz: HTMLElement) {
  const html = document.documentElement;
  const suavidad = html.style.scrollBehavior;
  html.style.scrollBehavior = "auto"; // el paginador mueve el scroll fotograma a fotograma

  /* Si alguna sección no cabe entera en la pantalla, no se pagina */
  const paradas = () => {
    const alto = window.innerHeight;
    const caben = [...raiz.querySelectorAll<HTMLElement>("[data-cabe]")].every((el) => el.offsetHeight <= alto + 2);
    if (!caben) return [];
    const secciones = [...raiz.querySelectorAll("[data-parada]")].map((el) =>
      Math.round(el.getBoundingClientRect().top + window.scrollY),
    );
    /* Con [data-libre], hasta la primera sección manda el scroll de siempre */
    if (raiz.querySelector("[data-libre]") && window.scrollY < secciones[0] - 2) return [];
    return [0, ...secciones, html.scrollHeight - alto];
  };
  const paginador = crearPaginador(paradas);

  const alTeclear = (evento: KeyboardEvent) => {
    if (evento.defaultPrevented || evento.ctrlKey || evento.metaKey || evento.altKey) return;
    if (document.body.style.overflow === "hidden") return;
    const foco = evento.target as Element;
    if (foco.closest?.('input, textarea, select, [role="dialog"], [contenteditable]')) return;
    if (evento.key === " " && foco.closest?.("button, a, summary")) return;
    const abajo = evento.key === "ArrowDown" || evento.key === "PageDown" || (evento.key === " " && !evento.shiftKey);
    const arriba = evento.key === "ArrowUp" || evento.key === "PageUp" || (evento.key === " " && evento.shiftKey);
    if (evento.key === "Home" || evento.key === "End") paginador.parar();
    if (!abajo && !arriba) return;
    if ((evento.repeat && paginador.ocupado()) || paginador.pasar(abajo ? 1 : -1)) evento.preventDefault();
  };

  const rueda = window.matchMedia(CON_RUEDA).matches;
  if (rueda) window.addEventListener("wheel", paginador.alGirar, { passive: false, capture: true });
  window.addEventListener("keydown", alTeclear);
  return {
    ir: (destino: HTMLElement) => paginador.ir(Math.round(destino.getBoundingClientRect().top + window.scrollY)),
    quitar: () => {
      paginador.parar();
      window.removeEventListener("wheel", paginador.alGirar, { capture: true });
      window.removeEventListener("keydown", alTeclear);
      html.style.scrollBehavior = suavidad;
    },
  };
}

export function useRecorrido(ref: RefObject<HTMLElement | null>, viva: boolean, deCartaEnCarta = true) {
  const irA = useRef(deslizar);

  useEffect(() => {
    const raiz = ref.current;
    if (!raiz || !viva) return;
    const soltarApertura = hundirApertura(
      raiz.querySelector<HTMLElement>(".ap")!,
      raiz.querySelector<HTMLElement>("[data-carta]")!,
    );

    const grande = window.matchMedia(GRANDE);
    let paginas: ReturnType<typeof paginar> | null = null;
    const alCambiar = () => {
      paginas?.quitar();
      paginas = deCartaEnCarta && grande.matches ? paginar(raiz) : null;
      irA.current = paginas?.ir ?? deslizar;
    };
    alCambiar();
    grande.addEventListener("change", alCambiar);

    /* Las secciones cambian de alto al activarse: quien llega con un enlace directo se recoloca */
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });

    return () => {
      grande.removeEventListener("change", alCambiar);
      paginas?.quitar();
      irA.current = deslizar;
      soltarApertura();
    };
  }, [ref, viva, deCartaEnCarta]);

  return useCallback(
    (selector: string) => {
      const destino = ref.current?.querySelector<HTMLElement>(selector);
      if (destino) irA.current(destino);
    },
    [ref],
  );
}
