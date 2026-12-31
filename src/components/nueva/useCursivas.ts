import { useEffect, type RefObject } from "react";

/* La firma de los títulos: la palabra en cursiva llega la última, saliendo de un desenfoque, como en
   Clases, Precios y Nuestro estudio. Allí el título está delante al abrir la página; aquí se llega
   bajando, así que la cursiva espera a estar dentro de la pantalla: si empieza en el borde de abajo,
   cuando la miras ya ha terminado. El efecto está en nueva.css. */
const CURSIVAS = ":is(h2, h3, .m-title-sm) em, .tf h3";

export function useCursivas(raiz: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("enfocada");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -18% 0px" },
    );
    raiz.current!.querySelectorAll(CURSIVAS).forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [raiz]);
}
