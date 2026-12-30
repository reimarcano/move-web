import { Link } from "react-router-dom";
import { bonosPrivados, planesGrupales, ventajasGrupales } from "../../data/planes";

/* «1 clase / semana» → «1 clase semanal» */
const semanal = (frecuencia: string) => frecuencia.replace(/ (clases?) \/ semana/, (_, c) => ` ${c} ${c === "clase" ? "semanal" : "semanales"}`);

/* Tarifas con la lectura de siempre (frecuencia, nombre, lema, precio y precio por clase), sin un
   botón por plan: en la home se comparan; se eligen en Precios. En el móvil, una fila por plan. */
export default function Tarifas() {
  return (
    <section id="tarifas" className="tf nv-seccion" data-bloque="tarifas" aria-labelledby="planes-titulo">
      <div className="nv-ancho">
        <div className="tf-cabeza">
          <div>
            <span className="m-eyebrow">Tarifas · Clases grupales</span>
            <h2 id="planes-titulo" className="nv-titulo reveal">
              Encuentra <em>tu ritmo.</em>
            </h2>
          </div>
          <p>Tres formas de hacer del Reformer parte de tu semana. Siempre en grupos reducidos, de máximo 4 personas.</p>
        </div>

        <ul className="tf-planes">
          {planesGrupales.map((plan) => (
            <li key={plan.nombre}>
              <p className="tf-frecuencia">
                {semanal(plan.frecuencia)}
                {plan.masElegido && <span> · Más elegido</span>}
              </p>
              <h3>{plan.nombre}</h3>
              <p className="tf-lema">{plan.lema}</p>
              <p className="tf-precio">
                <b>{plan.precio}&nbsp;€</b>/mes
              </p>
              <p className="tf-clase">{plan.porClase} por clase</p>
            </li>
          ))}
        </ul>

        <div className="tf-pie">
          <p>
            Todos los planes incluyen: {ventajasGrupales.map((v) => v.charAt(0).toLowerCase() + v.slice(1)).join(", ")}.
          </p>
          <Link to="/precios" className="btn-outline">Consultar todas las tarifas <span aria-hidden="true">→</span></Link>
        </div>

        <div className="tf-privadas">
          <h3>Sesiones privadas</h3>
          <p>
            Atención personalizada, adaptada a tu ritmo, tus objetivos y tu momento vital: valoración inicial completa, plan personalizado según tu
            cuerpo, nivel y objetivos, y ajustes sesión a sesión según tu evolución. Bonos desde {bonosPrivados[0].precio}&nbsp;€.
          </p>
          <Link to="/clases" className="nv-enlace">Descubre nuestras sesiones privadas <span aria-hidden="true">→</span></Link>
        </div>
      </div>
    </section>
  );
}
