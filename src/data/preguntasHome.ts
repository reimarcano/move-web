import { faqs } from "./faqs";

/* Las diez preguntas de siempre (faqs.ts, sin tocar una palabra), en dos grupos y una sola columna */
const deSiempre = (inicio: string) => {
  const faq = faqs.find((f) => f.question.startsWith(inicio));
  if (!faq) throw new Error(`Falta la pregunta «${inicio}»`);
  return faq;
};

export const gruposPreguntas = [
  {
    titulo: "Antes de empezar",
    preguntas: ["¿Puedo empezar", "¿Tenéis clase de prueba", "¿Cuáles son las tarifas", "¿Dónde está"].map(deSiempre),
  },
  {
    titulo: "Clases y metodología",
    preguntas: [
      "¿Cuántas personas",
      "¿Qué beneficios",
      "¿Qué diferencia",
      "¿Ayuda el Pilates",
      "¿Ofrecéis Pilates para embarazo",
      "¿Ofrecéis Pilates para postparto",
    ].map(deSiempre),
  },
];
