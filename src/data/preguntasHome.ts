import { faqs, type FAQ } from "./faqs";
import { MENSAJES, whatsappUrl } from "./whatsapp";
import { VALORACION_WHATSAPP_URL } from "./valoracion";

/* Las diez preguntas de siempre (faqs.ts, sin tocar una palabra), agrupadas por lo que preocupa.
   `extra`: preguntas nuevas, pendientes de aprobar. Solo dicen lo que la web ya decía en otro sitio. */

/* Enlaces que ayudan a seguir: una ruta por respuesta, y solo si aporta */
const ENLACES: Record<string, FAQ["link"]> = {
  "¿Cuántas personas hay por clase?": { label: "Ver cómo son las clases", href: "/clases" },
  "¿Qué diferencia hay entre Pilates Reformer y Pilates en suelo?": { label: "Conocer las clases de Reformer", href: "/clases" },
  "¿Ofrecéis Pilates para embarazo?": { label: "Ver para quién es cada clase", href: "/clases" },
  "¿Ofrecéis Pilates para postparto?": { label: "Ver para quién es cada clase", href: "/clases" },
  "¿Dónde está MOVE Pilates Boutique?": { label: "Ver el mapa y cómo llegar", href: "/contacto" },
};

const deSiempre = (inicio: string): FAQ => {
  const faq = faqs.find((f) => f.question.startsWith(inicio));
  if (!faq) throw new Error(`Falta la pregunta «${inicio}»`);
  return { ...faq, link: faq.link ?? ENLACES[faq.question] };
};

const extra = {
  primera: {
    question: "¿Cómo es la primera clase?",
    answer:
      "Primero te conocemos: tu nivel, tu postura, tus objetivos y cualquier molestia o lesión. Después descubres el método, con una sesión guiada de principio a fin y adaptada a tu ritmo, para sentir cómo trabaja tu cuerpo. Y al terminar te recomendamos el plan que mejor encaja contigo.",
  },
  reservar: {
    question: "¿Cómo puedo reservar una clase de Pilates Reformer?",
    answer:
      "Las reservas se hacen por WhatsApp y con la app TIMP. Si es tu primera vez, escríbenos por WhatsApp: te contamos cómo funciona y reservamos tu clase de valoración, que se abona al reservar.",
    link: { label: "Reservar por WhatsApp", href: VALORACION_WHATSAPP_URL },
  },
  horarios: {
    question: "¿Qué horarios tenéis disponibles?",
    answer:
      "Más abajo, en «Nos vemos en MOVE», tienes el horario en que abre el estudio. Para saber qué grupos tienen sitio ahora mismo, escríbenos y te lo confirmamos.",
    link: { label: "Consultar disponibilidad", href: whatsappUrl(MENSAJES.general) },
  },
} satisfies Record<string, FAQ>;

export const gruposPreguntas: { titulo: string; preguntas: FAQ[] }[] = [
  { titulo: "Antes de empezar", preguntas: [deSiempre("¿Puedo empezar"), deSiempre("¿Tenéis clase de prueba"), extra.primera] },
  { titulo: "Clases y metodología", preguntas: [deSiempre("¿Cuántas personas"), deSiempre("¿Qué beneficios"), deSiempre("¿Qué diferencia")] },
  { titulo: "Precios y reservas", preguntas: [deSiempre("¿Cuáles son las tarifas"), extra.reservar, extra.horarios] },
  { titulo: "Necesidades específicas", preguntas: [deSiempre("¿Ayuda el Pilates"), deSiempre("¿Ofrecéis Pilates para embarazo"), deSiempre("¿Ofrecéis Pilates para postparto")] },
  { titulo: "Ubicación y acceso", preguntas: [deSiempre("¿Dónde está")] },
];
