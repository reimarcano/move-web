import { useRef } from "react";
import { VALORACION_PRECIO, VALORACION_WHATSAPP_URL } from "../../data/valoracion";
import { useNaceDelBorde } from "../../hooks/useNaceDelBorde";

/* Clase de valoración: qué es, cuánto cuesta y el botón. Nada depende de una animación.
   Conserva el id de siempre (#primera-vez), por si algún anuncio o enlace apunta a él. */
export default function Valoracion() {
  const foto = useRef<HTMLElement>(null);
  useNaceDelBorde(foto, "derecha");
  return (
    <section className="vl m-band" id="primera-vez" data-bloque="valoracion" aria-labelledby="primera-vez-titulo">
      <figure ref={foto} className="vl-foto">
        <img
          src="/assets/move-acompana-aro-900.webp"
          srcSet="/assets/move-acompana-aro-900.webp 900w, /assets/move-acompana-aro.webp 1333w"
          sizes="(min-width: 900px) 48vw, 100vw"
          alt="Una instructora de MOVE sonríe mientras acompaña un ejercicio con el aro de Pilates"
          width={1333}
          height={2000}
          loading="lazy"
          decoding="async"
        />
      </figure>
      <div className="vl-copy">
        <span className="m-eyebrow m-eyebrow-light">Tu primera vez en MOVE</span>
        <h2 id="primera-vez-titulo" className="nv-titulo">
          Todo empieza por <em>conocerte.</em>
        </h2>
        <p className="vl-texto">
          Una primera clase para descubrir el Reformer, conocer tu punto de partida y encontrar la forma de entrenar que mejor encaja contigo. No necesitas experiencia previa.
        </p>
        <p className="vl-datos">
          <b>{VALORACION_PRECIO}&nbsp;€</b> 50 minutos, en un grupo de máximo 4 personas.
        </p>
        <p className="vl-nota">Se abonan al reservar y se descuentan de tu primer bono si decides continuar.</p>
        <div className="vl-accion">
          <a href={VALORACION_WHATSAPP_URL} target="_blank" rel="noreferrer" className="btn-inverted" data-reserva>
            Reservar mi clase de valoración
          </a>
        </div>
      </div>
    </section>
  );
}
