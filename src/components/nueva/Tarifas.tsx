import { Link } from "react-router-dom";
import { bonosPrivados, planesGrupales, ventajasGrupales } from "../../data/planes";

/* «1 clase / semana» → «1 clase semanal» */
const semanal = (frecuencia: string) => frecuencia.replace(/ (clases?) \/ semana/, (_, c) => ` ${c} ${c === "clase" ? "semanal" : "semanales"}`);

const incluye = ventajasGrupales.map((v) => v.charAt(0).toLowerCase() + v.slice(1));

/* Tarifas con la lectura de siempre (frecuencia, nombre, lema, precio y precio por clase), sin un
   botón por plan: en la home se comparan; se eligen en Precios. En el móvil, una fila por plan.
   En ordenador el apartado entero cabe en una pantalla. */
export default function Tarifas() {
  return (
    <section id="tarifas" className="tf nv-seccion" data-bloque="tarifas" aria-labelledby="planes-titulo">
      <div className="nv-ancho">
        <span className="m-eyebrow">Clases grupales</span>
        <h2 id="planes-titulo" className="nv-titulo reveal">
          Encuentra <em>tu ritmo.</em>
        </h2>

        <ul className="tf-planes">
          {planesGrupales.map((plan) => (
            <li key={plan.nombre}>
              <p className="tf-frecuencia">
                {semanal(plan.frecuencia)}
                {plan.masElegido && ", el más elegido"}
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
            Todos los planes incluyen {incluye.slice(0, -1).join(", ")} y {incluye.at(-1)}.
          </p>
          <Link to="/precios" className="btn-primary">Consultar todas las tarifas</Link>
        </div>

        <div className="tf-privadas">
          <h3>Sesiones privadas</h3>
          <p>
            Atención personalizada, adaptada a tu ritmo, tus objetivos y tu momento vital. Bonos desde {bonosPrivados[0].precio}&nbsp;€.
          </p>
          <Link to="/clases" className="nv-enlace">Descubre nuestras sesiones privadas</Link>
        </div>
      </div>
    </section>
  );
}
