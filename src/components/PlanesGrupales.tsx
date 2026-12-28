import { Link } from "react-router-dom";
import PlanColumnas from "./PlanColumnas";
import { planesGrupales, planWhatsappUrl, ventajasGrupales } from "../data/planes";

/* Home: planes de clases grupales, en orden (1, 2 y 3 clases por semana). Lo que comparten
   los tres planes se dice una sola vez, debajo. */
export default function PlanesGrupales() {
  return (
    <section className="m-section" aria-labelledby="planes-titulo">
      <div className="m-head">
        <span className="m-eyebrow reveal">Tarifas · Clases grupales</span>
        <h2 id="planes-titulo" className="m-title reveal reveal-delay-1">
          Encuentra <em>tu ritmo.</em>
        </h2>
        <p className="m-intro reveal reveal-delay-2">
          Tres formas de hacer del Reformer parte de tu semana. Siempre en grupos de máximo 4
          personas.
        </p>
      </div>

      <PlanColumnas planes={planesGrupales} periodo="mes" unidad="clase" enlace={planWhatsappUrl} />

      <div className="pl-incluye reveal">
        <span className="m-eyebrow">Todos los planes incluyen</span>
        <ul>
          {ventajasGrupales.map((v) => (
            <li key={v}>{v}</li>
          ))}
        </ul>
      </div>

      <div className="m-foot reveal">
        <p className="m-closing">¿Prefieres sesiones privadas 1:1? Bonos desde 210 €.</p>
        <Link to="/precios" className="btn-outline">
          Ver todas las tarifas
        </Link>
      </div>
    </section>
  );
}
