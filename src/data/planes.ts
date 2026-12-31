import { whatsappUrl } from "./whatsapp";

export interface Plan {
  nombre: string;
  lema: string;
  precio: number;
  porClase: string;
  masElegido?: boolean;
  /* Solo en los planes mensuales: cuántas clases por semana */
  frecuencia?: string;
}

export interface PlanGrupal extends Plan {
  frecuencia: string;
}

/* Planes de clases grupales: los mismos nombres en el Home y en Precios */
export const planesGrupales: PlanGrupal[] = [
  { nombre: "Movimiento", frecuencia: "1 clase / semana", lema: "Tu momento de la semana.", precio: 115, porClase: "28,75 €" },
  { nombre: "Transición", frecuencia: "2 clases / semana", lema: "Constancia que se nota.", precio: 190, porClase: "23,75 €", masElegido: true },
  { nombre: "Transformación", frecuencia: "3 clases / semana", lema: "Tu práctica, a fondo.", precio: 220, porClase: "18,33 €" },
];

export const ventajasGrupales = ["Grupos de máx. 4 personas", "Validez de 35 días", "Descuentos en eventos MOVE"];

/* «1 clase / semana» → «1 clase a la semana» */
export const cadaSemana = (plan: PlanGrupal) => plan.frecuencia.replace(" / ", " a la ");

export const planWhatsappUrl = (plan: PlanGrupal) =>
  whatsappUrl(
    `me interesa el plan ${plan.nombre}, de ${cadaSemana(plan)}. Me gustaría saber cómo podría empezar.`
  );

/* Sesiones privadas 1:1: el precio es por bono, no al mes */
export const bonosPrivados: Plan[] = [
  { nombre: "Bono de 4 sesiones", lema: "Un trabajo solo para ti.", precio: 210, porClase: "52,50 €" },
  { nombre: "Bono de 8 sesiones", lema: "Más tiempo para avanzar.", precio: 400, porClase: "50 €" },
];

export const bonoWhatsappUrl = (bono: Plan) =>
  whatsappUrl(`me interesa el ${bono.nombre.toLowerCase()} privadas. Me gustaría saber cómo podría empezar.`);
