import type { Plan } from "../data/planes";

interface PlanColumnasProps<P extends Plan> {
  planes: P[];
  /* Lo que cubre el precio grande: "mes", "bono" */
  periodo: string;
  /* La unidad del precio desglosado: "clase", "sesión" */
  unidad: string;
  enlace: (plan: P) => string;
}

/* Planes como columnas editoriales, sin tarjetas: la misma lectura de precio en el Home y en
   Precios, para grupales y privadas. Los filetes que las separan se dibujan al entrar; el más
   elegido lleva su etiqueta sobre un filete superior y el botón lleno. */
export default function PlanColumnas<P extends Plan>({ planes, periodo, unidad, enlace }: PlanColumnasProps<P>) {
  return (
    <div className={`pl-grid${planes.length === 2 ? " is-duo" : ""}`}>
      {planes.map((plan, i) => (
        <article
          key={plan.nombre}
          className={`pl-card reveal reveal-delay-${i + 1}${plan.masElegido ? " is-key" : ""}`}
        >
          {plan.masElegido && <span className="pl-badge">Más elegido</span>}
          {plan.frecuencia && <span className="pl-freq">{plan.frecuencia}</span>}
          <h3>{plan.nombre}</h3>
          <p className="pl-lema">{plan.lema}</p>
          <p className="pl-price">
            <b>{plan.precio}</b>
            <span>/ {periodo}</span>
          </p>
          {/* El precio desglosado, justo debajo del total: se leen juntos */}
          <p className="pl-per">
            {plan.porClase} por {unidad}
          </p>
          <a
            href={enlace(plan)}
            target="_blank"
            rel="noreferrer"
            className={`pl-btn ${plan.masElegido ? "btn-primary" : "btn-outline"}`}
            aria-label={`Elegir ${plan.nombre} por WhatsApp`}
          >
            Elegir {plan.nombre}
          </a>
        </article>
      ))}
    </div>
  );
}
