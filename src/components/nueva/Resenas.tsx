import { useCallback, useEffect, useRef, useState } from "react";
import { GOOGLE_RESENAS_URL, reviewsData } from "../../data/resenas";
import { GoogleLogo } from "../Reviews";

/* Primero las que hablan de atención, enseñanza y evolución. Están las doce, enteras y sin tocar */
const ORDEN = ["eriko", "adriana", "alejandra", "zuly", "linette", "carlos", "javier", "stephanie", "elvira", "dayana", "miriam", "luz-marina"];
const resenas = [...reviewsData].sort((a, b) => ORDEN.indexOf(a.id) - ORDEN.indexOf(b.id));

/* Reseñas en una fila que se recorre a mano: con el dedo, el teclado o los dos botones. No avanza
   sola y ninguna se oculta: quien no usa ratón, un lector de pantalla y un buscador leen lo mismo. */
export default function Resenas() {
  const fila = useRef<HTMLUListElement>(null);
  const [vista, setVista] = useState({ desde: 1, hasta: 1, inicio: true, fin: false });

  const mide = useCallback(() => {
    const el = fila.current;
    if (!el) return;
    const paso = (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft;
    const desde = Math.round(el.scrollLeft / paso);
    const caben = Math.max(1, Math.round(el.clientWidth / paso));
    setVista({
      desde: desde + 1,
      hasta: Math.min(desde + caben, resenas.length),
      inicio: el.scrollLeft < 8,
      fin: el.scrollLeft > el.scrollWidth - el.clientWidth - 8,
    });
  }, []);

  useEffect(() => {
    mide();
    const tamano = new ResizeObserver(mide);
    tamano.observe(fila.current!);
    return () => tamano.disconnect();
  }, [mide]);

  const pasa = (sentido: 1 | -1) => {
    const el = fila.current!;
    const calma = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: sentido * el.clientWidth, behavior: calma ? "auto" : "smooth" });
  };

  return (
    <section id="resenas" className="rs bg-arena" data-bloque="resenas" aria-labelledby="resenas-titulo">
      <div className="nv-ancho rs-cabeza">
        <div>
          <span className="m-eyebrow">Reseñas en Google</span>
          <h2 id="resenas-titulo" className="nv-titulo reveal">
            Lo que dicen <em>nuestros alumnos.</em>
          </h2>
        </div>
        <div className="rs-mandos">
          <span aria-live="polite">
            {vista.desde === vista.hasta ? vista.desde : `${vista.desde}–${vista.hasta}`} de {resenas.length}
          </span>
          <button type="button" onClick={() => pasa(-1)} disabled={vista.inicio}>Anteriores</button>
          <button type="button" onClick={() => pasa(1)} disabled={vista.fin}>Siguientes</button>
        </div>
      </div>

      <ul ref={fila} className="rs-fila" onScroll={mide} tabIndex={0} aria-label="Reseñas de alumnos en Google">
        {resenas.map((r) => (
          <li key={r.id}>
            <figure>
              <blockquote cite={GOOGLE_RESENAS_URL}>
                <p className="rs-frase">{r.destacado}</p>
              </blockquote>
              <figcaption>{r.name}</figcaption>
              <details>
                <summary aria-label={`Leer la reseña completa de ${r.name}`}>Leer reseña completa</summary>
                <p>{r.text}</p>
              </details>
            </figure>
          </li>
        ))}
      </ul>

      <div className="nv-ancho">
        <a href={GOOGLE_RESENAS_URL} target="_blank" rel="noopener noreferrer" className="rs-google">
          <GoogleLogo /> Ver todas las reseñas en Google
        </a>
      </div>
    </section>
  );
}
