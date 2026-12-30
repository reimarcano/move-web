import { Link } from "react-router-dom";
import type { FAQ } from "../../data/faqs";
import { gruposPreguntas } from "../../data/preguntasHome";
import { MENSAJES, whatsappUrl } from "../../data/whatsapp";

/* <details>: se abre con ratón, dedo, teclado o buscando en la página, y funciona sin JavaScript */
function Pregunta({ question, answer, link }: FAQ) {
  return (
    <details className="pq-item">
      <summary>
        <span>{question}</span>
        <span className="fq-toggle" aria-hidden="true" />
      </summary>
      <div className="pq-respuesta">
        <p>{answer}</p>
        {link &&
          (link.href.startsWith("/") ? (
            <Link to={link.href} className="nv-enlace">{link.label} <span aria-hidden="true">→</span></Link>
          ) : (
            <a href={link.href} target="_blank" rel="noreferrer" className="nv-enlace">{link.label} <span aria-hidden="true">→</span></a>
          ))}
      </div>
    </details>
  );
}

export default function Preguntas() {
  const columnas = [gruposPreguntas.slice(0, 2), gruposPreguntas.slice(2)];
  return (
    <section id="preguntas" className="pq nv-seccion bg-arena" data-bloque="preguntas" aria-labelledby="preguntas-titulo">
      <div className="nv-ancho">
        <div className="pq-cabeza">
          <h2 id="preguntas-titulo" className="nv-titulo reveal">
            Preguntas <em>frecuentes.</em>
          </h2>
          <p>
            ¿Tienes más preguntas?{" "}
            <a href={whatsappUrl(MENSAJES.dudas)} target="_blank" rel="noreferrer" className="nv-enlace">Escríbenos por WhatsApp</a>
          </p>
        </div>
        <div className="pq-columnas">
          {columnas.map((grupos) => (
            <div key={grupos[0].titulo}>
              {grupos.map((g) => (
                <section key={g.titulo} className="pq-grupo">
                  <h3 className="m-eyebrow">{g.titulo}</h3>
                  {g.preguntas.map((p) => (
                    <Pregunta key={p.question} {...p} />
                  ))}
                </section>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
