import { VALORACION_PRECIO, VALORACION_WHATSAPP_URL } from "../../data/valoracion";

/* Portada de la nueva home: una pantalla y poco más.
   El titular, el precio y los dos botones están desde el primer fotograma, escritos en el HTML. La
   foto nace de un punto y se abre en círculo, como hasta ahora, pero sola: en segundo y medio, sin
   esperar al scroll ni al JavaScript (es una animación de CSS). */

const INDICE = [
  { a: "#resenas", texto: "Reseñas" },
  { a: "#tarifas", texto: "Tarifas" },
  { a: "#preguntas", texto: "Preguntas" },
  { a: "#ubicacion", texto: "Horario y ubicación" },
];

export default function Portada() {
  return (
    <section className="pt" data-bloque="portada" aria-label="Portada">
      <div className="pt-foto">
        <picture>
          <source
            type="image/webp"
            srcSet="/assets/move-portada-reformer-arco-900.webp 900w, /assets/move-portada-reformer-arco-1333.webp 1333w"
            sizes="(min-width: 768px) 58vw, 100vw"
          />
          <img
            src="/assets/move-portada-reformer-arco.jpg"
            alt="Alumna de MOVE en un estiramiento en arco sobre el Pilates Reformer, a contraluz en el estudio de Pozuelo"
            width={1333}
            height={2000}
            fetchPriority="high"
            decoding="async"
          />
        </picture>
      </div>

      <div className="pt-texto">
        <h1>
          <span className="pt-linea">Tu estudio de</span>{" "}
          <span className="pt-palabra">Pilates</span>{" "}
          <span className="pt-palabra pt-palabra--it">Reformer</span>{" "}
          <span className="pt-linea">en Pozuelo de Alarcón</span>
        </h1>
        <p className="pt-lead">Grupos de máximo cuatro personas. Una atención que se nota desde la primera clase.</p>
        <div className="pt-acciones">
          <a href={VALORACION_WHATSAPP_URL} target="_blank" rel="noreferrer" className="btn-primary" data-reserva>
            Reserva tu valoración · {VALORACION_PRECIO}&nbsp;€
          </a>
          <a href="#primera-vez" className="nv-enlace">Descubre cómo es tu primera clase <span aria-hidden="true">↓</span></a>
        </div>
        {/* Atajos para quien viene a comparar: no le obligan a recorrer la página entera */}
        <nav className="pt-indice" aria-label="En esta página">
          {INDICE.map(({ a, texto }) => (
            <a key={a} href={a}>{texto}</a>
          ))}
        </nav>
      </div>
    </section>
  );
}
