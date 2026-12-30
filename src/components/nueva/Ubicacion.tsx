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
          Nos vemos <em>en MOVE.</em>
        </h2>
        {/* La frase de Génesis, la misma que ya firma en la web */}
        <blockquote className="ub-frase">
          <p>
            “Move no es solo un estudio de Pilates Reformer, es un refugio en Pozuelo de Alarcón diseñado con intención, sensibilidad y propósito. Un
            espacio donde cada detalle está pensado para invitarte a reconectar contigo.”
          </p>
          <footer>Génesis Romero</footer>
        </blockquote>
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
          <a href={GOOGLE_RESENAS_URL} target="_blank" rel="noreferrer" className="btn-outline" data-mapa>Cómo llegar <span aria-hidden="true">→</span></a>
          <a href={whatsappUrl(MENSAJES.general)} target="_blank" rel="noreferrer" className="nv-enlace">Consultar disponibilidad <span aria-hidden="true">→</span></a>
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
