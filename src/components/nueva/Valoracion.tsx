import { useRef } from "react";
import { VALORACION_PRECIO, VALORACION_WHATSAPP_URL } from "../../data/valoracion";
import { useNaceDelBorde } from "../../hooks/useNaceDelBorde";

const DATOS = [
  { etiqueta: "Duración", valor: "50 minutos" },
  { etiqueta: "Grupo", valor: "Máximo 4 personas" },
  { etiqueta: "Precio", valor: `${VALORACION_PRECIO}\u00a0€` },
];

/* Clase de valoración: una sola presentación, los datos y el botón. Nada depende de una animación.
   Conserva el id de siempre (#primera-vez), por si algún anuncio o enlace apunta a él. */
export default function Valoracion() {
  const foto = useRef<HTMLElement>(null);
  useNaceDelBorde(foto, "izquierda");
  return (
    <section className="vl m-band" id="primera-vez" data-bloque="valoracion" aria-labelledby="primera-vez-titulo">
      <figure ref={foto} className="vl-foto">
        <img
          src="/assets/clases/valoracion-900.webp"
          srcSet="/assets/clases/valoracion-900.webp 900w, /assets/clases/valoracion-1700.webp 1700w"
          sizes="(min-width: 900px) 48vw, 100vw"
          alt="Cuatro alumnas conversan y sonríen sobre sus Reformers antes de empezar la clase"
          width={1700}
          height={1785}
          loading="lazy"
          decoding="async"
        />
      </figure>
      <div className="vl-copy" data-reserva>
        <span className="m-eyebrow m-eyebrow-light">Tu primera vez en MOVE</span>
        <h2 id="primera-vez-titulo" className="nv-titulo">
          Todo empieza por <em>conocerte.</em>
        </h2>
        <p className="vl-texto">
          Una primera clase para descubrir el Reformer, conocer tu punto de partida y encontrar la forma de entrenar que mejor encaja contigo.
        </p>
        <h3 className="vl-ficha">Clase de valoración</h3>
        <dl className="vl-datos">
          {DATOS.map(({ etiqueta, valor }) => (
            <div key={etiqueta}>
              <dt>{etiqueta}</dt>
              <dd>{valor}</dd>
            </div>
          ))}
        </dl>
        <p className="vl-nota">
          Los {VALORACION_PRECIO}&nbsp;€ se abonan al reservar y se descuentan de tu primer bono si decides continuar.
        </p>
        <div className="vl-accion">
          <a href={VALORACION_WHATSAPP_URL} target="_blank" rel="noreferrer" className="btn-inverted">
            Reservar mi clase de valoración
          </a>
          <p>No necesitas experiencia previa.</p>
        </div>
      </div>
    </section>
  );
}
