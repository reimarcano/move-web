import { Link } from "react-router-dom";
import { bonosPrivados, cadaSemana, planesGrupales } from "../../data/planes";

/* Tarifas para comparar de un vistazo: cuántas clases y cuánto cuestan. Los nombres de los planes,
   sus lemas y las condiciones están en Precios. El precio del plan va sin «€» a la vista, como en
   Precios; quien usa lector de pantalla oye «115 euros al mes». */
export default function Tarifas() {
  return (
    <section id="tarifas" className="tf nv-seccion" data-bloque="tarifas" aria-labelledby="planes-titulo">
      <div className="nv-ancho">
        <span className="m-eyebrow">Clases grupales</span>
        <h2 id="planes-titulo" className="nv-titulo reveal">
          Encuentra <em>tu ritmo.</em>
        </h2>

        <ul className="tf-planes" aria-label="Precios de las clases grupales de Pilates Reformer">
          {planesGrupales.map((plan) => (
            <li key={plan.nombre}>
              <h3>{cadaSemana(plan)}</h3>
              <p className="tf-precio">
                <b>{plan.precio}</b>
                <span className="sr-only"> euros al mes</span>
                <span aria-hidden="true"> /mes</span>
              </p>
              <p className="tf-clase">{plan.porClase.replace(" ", "\u00a0")} por clase</p>
            </li>
          ))}
        </ul>

        <div className="tf-pie">
          <Link to="/precios" className="btn-primary">Consultar todas las tarifas</Link>
          {/* El ancla es el id de ese apartado en Precios (Pricing.tsx) */}
          <Link to="/precios#privadas" className="nv-enlace tf-privadas">
            Sesiones privadas 1:1 <i>·</i> Bonos desde {bonosPrivados[0].precio}&nbsp;€<span aria-hidden="true">&nbsp;→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
