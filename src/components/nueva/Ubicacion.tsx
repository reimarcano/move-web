import { useRef } from "react";
import { DIRECCION, horario } from "../../data/horario";
import { GOOGLE_RESENAS_URL } from "../../data/resenas";
import { MENSAJES, whatsappUrl } from "../../data/whatsapp";
import { useNaceDelBorde } from "../../hooks/useNaceDelBorde";

export default function Ubicacion() {
  const foto = useRef<HTMLElement>(null);
  useNaceDelBorde(foto, "derecha");
  return (
    <section id="ubicacion" className="ub" data-bloque="ubicacion" aria-labelledby="ubicacion-titulo">
      <div className="ub-copy">
        <h2 id="ubicacion-titulo" className="nv-titulo reveal">
          Nos vemos <em>en Move.</em>
        </h2>
        <div className="ub-datos">
          <address>
            {DIRECCION.calle}
            <br />
            {DIRECCION.localidad}
            <br />
            {DIRECCION.acceso}
          </address>
          <dl aria-label="Horario de apertura">
            {horario.map((h) => (
              <div key={h.dias}>
                <dt>{h.dias}</dt>
                <dd>{h.horas}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="ub-acciones">
          <a href={GOOGLE_RESENAS_URL} target="_blank" rel="noreferrer" className="btn-primary" data-mapa>Cómo llegar</a>
          <a href={whatsappUrl(MENSAJES.general)} target="_blank" rel="noreferrer" className="btn-primary">Consultar disponibilidad</a>
        </div>
      </div>
      <figure ref={foto} className="ub-foto">
        <img
          src="/assets/01-move-pilates-pozuelo-900.webp"
          srcSet="/assets/01-move-pilates-pozuelo-900.webp 900w, /assets/01-move-pilates-pozuelo.webp 1891w"
          sizes="(min-width: 900px) 50vw, 100vw"
          alt="Sala de MOVE Pilates Boutique en Pozuelo de Alarcón, con los Reformers de madera frente al ventanal"
          width={1891}
          height={2560}
          loading="lazy"
          decoding="async"
        />
      </figure>
    </section>
  );
}
