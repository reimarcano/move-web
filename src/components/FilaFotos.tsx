import { useEffect, useRef, type ReactNode } from "react";

const RITMO = 24; // px/s: avance muy calmado hacia la izquierda
const EMPUJE_SCROLL = 0.2; // px de fila por px de scroll de la página: la acompaña, no la lanza
const FOTOS_A_LA_VISTA = 9; // las que caben, como mucho, en una pantalla muy ancha

/* Fila de fotos verticales grandes (Instagram en la home y Precios, y los recuerdos de Eventos).
   Avanza sola en bucle: la lista se repite las veces necesarias para llenar cualquier pantalla. Se
   arrastra con el ratón o el dedo y sigue con la inercia del gesto; el scroll de la página la empuja
   un poco, y con el cursor encima se detiene. Con movimiento reducido no se mueve sola: se desliza a mano.
   Quien la usa pinta cada foto: un enlace o un botón con la clase "ig-tile". */
export default function FilaFotos<T>({
  fotos,
  children,
}: {
  fotos: T[];
  children: (foto: T, index: number, copia: boolean) => ReactNode;
}) {
  const total = fotos.length;
  const listas = 1 + Math.ceil(FOTOS_A_LA_VISTA / total);
  const tiraRef = useRef<HTMLDivElement>(null);
  const filaRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const tira = tiraRef.current;
    const fila = filaRef.current;
    if (!tira || !fila) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let vuelta = 0; // lo que mide una lista completa, con su último hueco
    let pos = 0;
    let velocidad = RITMO;
    let meta = RITMO;
    let pendiente = 0; // desplazamiento extra (scroll, trackpad, teclado) que se reparte con suavidad
    let visible = false;
    let antes = 0;
    let raf = 0;
    const medir = () => {
      vuelta = (fila.children[total] as HTMLElement).offsetLeft - (fila.children[0] as HTMLElement).offsetLeft;
    };

    const fotograma = (ahora: number) => {
      const dt = Math.min(0.05, (ahora - antes) / 1000);
      antes = ahora;
      if (!arrastrando) {
        velocidad += (meta - velocidad) * (1 - Math.exp(-dt * 3.2));
        pos += velocidad * dt;
      }
      const paso = pendiente * (1 - Math.exp(-dt / 0.14));
      pendiente -= paso;
      pos = (((pos + paso) % vuelta) + vuelta) % vuelta;
      fila.style.transform = `translate3d(${-pos}px, 0, 0)`;
      raf = visible ? requestAnimationFrame(fotograma) : 0;
    };

    // Solo se anima mientras la sección está en pantalla
    const observador = new IntersectionObserver(([entrada]) => {
      visible = entrada.isIntersecting;
      if (!visible || raf) return;
      antes = performance.now();
      raf = requestAnimationFrame(fotograma);
    });
    observador.observe(tira);
    const tamano = new ResizeObserver(medir);
    tamano.observe(tira);
    medir();

    const control = new AbortController();
    const { signal } = control;

    // Arrastre: el gesto horizontal es de la fila; el vertical, de la página (touch-action: pan-y)
    let arrastrando = false;
    let pulsado = false;
    let movido = false;
    let x0 = 0;
    let y0 = 0;
    let ultimoX = 0;
    let ultimoT = 0;
    let gesto = 0;
    tira.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== 0) return;
        pulsado = true;
        movido = false;
        gesto = 0;
        x0 = ultimoX = e.clientX;
        y0 = e.clientY;
        ultimoT = e.timeStamp;
      },
      { signal },
    );
    tira.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "touch" && !arrastrando) meta = (e.target as HTMLElement).closest(".ig-tile") ? 0 : RITMO;
        if (!pulsado) return;
        if (!arrastrando) {
          const dx = Math.abs(e.clientX - x0);
          if (dx < 6 || dx < Math.abs(e.clientY - y0)) return;
          arrastrando = movido = true;
          tira.setPointerCapture(e.pointerId);
          tira.classList.add("is-arrastrada");
        }
        const dx = e.clientX - ultimoX;
        pos -= dx;
        gesto = gesto * 0.6 + (dx / Math.max(1, e.timeStamp - ultimoT)) * 1000 * 0.4;
        ultimoX = e.clientX;
        ultimoT = e.timeStamp;
      },
      { signal },
    );
    const soltar = (e: PointerEvent) => {
      if (arrastrando) velocidad = e.timeStamp - ultimoT < 80 ? Math.max(-1400, Math.min(1400, -gesto)) : 0;
      arrastrando = pulsado = false;
      tira.classList.remove("is-arrastrada");
      setTimeout(() => (movido = false), 50); // pasado el clic del propio gesto
    };
    tira.addEventListener("pointerup", soltar, { signal });
    tira.addEventListener("pointercancel", soltar, { signal });
    tira.addEventListener(
      "pointerleave",
      () => {
        if (arrastrando) return;
        pulsado = false;
        meta = RITMO;
      },
      { signal },
    );
    // Un arrastre no debe abrir la foto al soltar sobre ella
    tira.addEventListener(
      "click",
      (e) => {
        if (!movido) return;
        e.preventDefault();
        e.stopPropagation();
      },
      { signal, capture: true },
    );

    // Desplazamiento lateral del trackpad; el vertical sigue siendo de la página
    tira.addEventListener(
      "wheel",
      (e) => {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        e.preventDefault();
        pendiente += e.deltaX;
      },
      { signal, passive: false },
    );

    // El scroll de la página empuja la fila: al bajar avanza y al subir retrocede
    let scrollAntes = window.scrollY;
    window.addEventListener(
      "scroll",
      () => {
        if (visible) pendiente += (window.scrollY - scrollAntes) * EMPUJE_SCROLL;
        scrollAntes = window.scrollY;
      },
      { signal, passive: true },
    );

    // Con el teclado, la foto enfocada viene al centro y la fila espera
    tira.addEventListener(
      "focusin",
      (e) => {
        const foto = e.target as HTMLElement;
        if (!foto.matches(":focus-visible")) return;
        tira.parentElement!.scrollLeft = 0; // el navegador intenta desplazar la sección para mostrar el foco
        const caja = foto.getBoundingClientRect();
        pendiente = caja.left + caja.width / 2 - tira.clientWidth / 2;
        velocidad = meta = 0;
      },
      { signal },
    );
    tira.addEventListener("focusout", () => (meta = RITMO), { signal });

    return () => {
      cancelAnimationFrame(raf);
      observador.disconnect();
      tamano.disconnect();
      control.abort();
    };
  }, [total]);

  return (
    <div className="ig-strip" ref={tiraRef}>
      <ul className="ig-track" ref={filaRef}>
        {Array.from({ length: listas }, (_, lista) =>
          fotos.map((foto, i) => (
            <li key={`${lista}-${i}`} aria-hidden={lista > 0 || undefined}>
              {children(foto, i, lista > 0)}
            </li>
          )),
        )}
      </ul>
    </div>
  );
}
