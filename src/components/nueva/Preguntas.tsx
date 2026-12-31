import { useState } from "react";
import FaqItem from "../FaqItem";
import { gruposPreguntas } from "../../data/preguntasHome";
import { MENSAJES, whatsappUrl } from "../../data/whatsapp";

/* Preguntas frecuentes con el formato de siempre: la cabecera se queda quieta mientras se lee la
   lista, una pregunta debajo de otra. Solo cambia que van en dos grupos con su título. */
export default function Preguntas() {
  const [abierta, setAbierta] = useState<number | null>(null);
  let numero = -1;
  return (
    <section id="preguntas" className="m-section bg-arena pq" data-bloque="preguntas" aria-labelledby="preguntas-titulo">
      <div className="fq-layout">
        <div className="fq-aside">
          <h2 id="preguntas-titulo" className="m-title reveal">
            Preguntas <em>frecuentes.</em>
          </h2>
          <div className="fq-contact reveal reveal-delay-2">
            <p className="m-closing">¿Tienes más preguntas?</p>
            <a
              href={whatsappUrl(MENSAJES.dudas)}
              target="_blank"
              rel="noreferrer"
              className="btn-primary"
              aria-label="Escríbenos por WhatsApp para más información"
            >
              Escríbenos por WhatsApp
            </a>
          </div>
        </div>
        <div className="fq-list">
          {gruposPreguntas.map(({ titulo, preguntas }) => (
            <div key={titulo} className="pq-grupo">
              <h3 className="m-eyebrow reveal">{titulo}</h3>
              {preguntas.map((faq) => {
                const i = ++numero;
                return (
                  <FaqItem
                    key={faq.question}
                    faq={faq}
                    index={i}
                    isOpen={abierta === i}
                    onToggle={() => setAbierta((antes) => (antes === i ? null : i))}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
