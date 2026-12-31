import { useEffect, type RefObject } from "react";

/* La firma de los títulos: la palabra en cursiva llega la última, saliendo de un desenfoque, como en
   Clases, Precios y Nuestro estudio. Allí el título está delante al abrir la página; aquí se llega
   bajando, así que la cursiva espera a estar dentro de la pantalla: si empieza en el borde de abajo,
   cuando la miras ya ha terminado. El efecto está en nueva.css. */
const PALABRAS = ":is(h2, h3, .m-title-sm) em";
/* Los títulos enteros en cursiva entran antes: si no, se leería su texto sin título. Y «pensada para ti.»,
   que en un móvil bajo queda al pie de la pantalla al llegar desde la portada y dejaba la frase a medias */
const TITULOS = ".tf h3, .pv-title em";

export function useCursivas(raiz: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const vigila = (cuales: string, margen: string) => {
      const io = new IntersectionObserver(
        (entradas) => {
          for (const e of entradas) {
            if (!e.isIntersecting) continue;
            e.target.classList.add("enfocada");
            io.unobserve(e.target);
          }
        },
        { rootMargin: `0px 0px ${margen} 0px` },
      );
      raiz.current!.querySelectorAll(cuales).forEach((el) => io.observe(el));
      return io;
    };
    const vigias = [vigila(PALABRAS, "-18%"), vigila(TITULOS, "-4%")];
    return () => vigias.forEach((io) => io.disconnect());
  }, [raiz]);
}
