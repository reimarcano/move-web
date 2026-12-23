/* WhatsApp: número, mensajes predeterminados y marca de origen.
   Cada mensaje revela, en su primera frase, de dónde viene el contacto:
     "os he encontrado en Google…"    → anuncio de Google Ads
     "he estado viendo vuestra web…"  → cualquier otra visita

   Las páginas se publican ya renderizadas (scripts/prerender.ts), así que los
   enlaces salen siempre con el saludo de la web. Si la visita llegó desde un
   anuncio, el saludo se cambia en el momento del clic (iniciarOrigenWhatsapp). */

export const WHATSAPP_NUMBER = "34654495508";

const APERTURA_WEB = "Hola, he estado viendo vuestra web y";
const APERTURA_ADS = "Hola, os he encontrado en Google y";

const ORIGEN_KEY = "move-origen";
type Origen = "ads" | "web";

/* Google Ads añade gclid (o gbraid/wbraid en iOS) al aterrizar.
   Solo se guarda la etiqueta "ads" en la sesión, nunca el identificador. */
export function origenVisita(): Origen {
  if (typeof window === "undefined") return "web";
  try {
    const params = new URLSearchParams(window.location.search);
    const medio = (params.get("utm_medium") ?? "").toLowerCase();
    const fuente = (params.get("utm_source") ?? "").toLowerCase();
    const esAds =
      params.has("gclid") || params.has("gbraid") || params.has("wbraid") ||
      (fuente.includes("google") && ["cpc", "ppc", "paid", "paidsearch"].includes(medio));
    if (esAds) window.sessionStorage.setItem(ORIGEN_KEY, "ads");
    return window.sessionStorage.getItem(ORIGEN_KEY) === "ads" ? "ads" : "web";
  } catch {
    return "web";
  }
}

/* `cuerpo` continúa la apertura: empieza en minúscula, tras la "y". */
export const whatsappUrl = (cuerpo: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`${APERTURA_WEB} ${cuerpo}`)}`;

/* Se llama una vez en el navegador, antes de pintar la app: recuerda si la visita
   llegó desde un anuncio y, en ese caso, cambia el saludo del enlace de WhatsApp
   justo al pulsarlo (fase de captura, antes de que la analítica lo lea). */
export function iniciarOrigenWhatsapp() {
  if (origenVisita() !== "ads") return;
  const web = encodeURIComponent(APERTURA_WEB);
  const ads = encodeURIComponent(APERTURA_ADS);
  const cambiarSaludo = (event: Event) => {
    const link = event.target instanceof Element ? event.target.closest("a") : null;
    const href = link?.getAttribute("href");
    if (link && href?.includes(web)) link.setAttribute("href", href.replace(web, ads));
  };
  document.addEventListener("click", cambiarSaludo, true);
  document.addEventListener("auxclick", cambiarSaludo, true);
}

/* Mensajes por botón: cortos, en primera persona y terminando en una pregunta
   que la bienvenida automática de WhatsApp responde ("¿cómo empiezo?"). */
export const MENSAJES = {
  general: "me gustaría saber un poco más sobre las clases. ¿Me contáis cómo funciona?",
  dudas: "tengo un par de dudas antes de animarme. ¿Os puedo preguntar por aquí?",
  elegirClase: "no tengo muy claro qué tipo de clase me iría mejor. ¿Me ayudáis a elegir?",
  elegirPlan: "estoy pensando en empezar, pero no sé muy bien qué plan me vendría mejor. ¿Me echáis una mano?",
  visita: "me encantaría conocer el estudio y probar una clase. ¿Me contáis cómo podría empezar?",
  contacto: "quería haceros una consulta, si tenéis un momento.",
  valoracion: "me apetece probar la clase de valoración. ¿Me contáis cómo puedo reservarla?",
  listaRetiro: "me encantaría apuntarme a la lista de espera del próximo retiro de bienestar. ¿Me avisáis cuando haya fecha?",
  listaBrunch: "me encantaría apuntarme a la lista de espera del próximo Pilates Brunch. ¿Me avisáis cuando haya fecha?",
  listaEventos: "me encantaría apuntarme a la lista de espera de la próxima experiencia MOVE. ¿Me avisáis cuando haya fecha?",
} as const;
