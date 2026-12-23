/* WhatsApp: número, mensajes predeterminados y marca de origen.
   Cada mensaje revela, en su primera frase, de dónde viene el contacto. */

export const WHATSAPP_NUMBER = "34654495508";

const ORIGEN_KEY = "move-origen";
type Origen = "ads" | "web";

/* Google Ads añade gclid (o gbraid/wbraid en iOS) al aterrizar.
   Solo se guarda la etiqueta "ads" en la sesión, nunca el identificador. */
function detectarOrigen(): Origen {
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

export const origenVisita = detectarOrigen;

/* La marca de origen va dentro de la propia frase de apertura,
   para que se lea natural y nadie la borre:
     "os he encontrado en Google…"    → anuncio de Google Ads
     "he estado viendo vuestra web…"  → cualquier otra visita */
const apertura = () =>
  detectarOrigen() === "ads"
    ? "Hola, os he encontrado en Google y"
    : "Hola, he estado viendo vuestra web y";

/* `cuerpo` continúa la apertura: empieza en minúscula, tras la "y". */
export const whatsappUrl = (cuerpo: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`${apertura()} ${cuerpo}`)}`;

/* Mensajes por botón: cortos, en primera persona y terminando en una pregunta
   que la bienvenida automática de WhatsApp responde ("¿cómo empiezo?"). */
export const MENSAJES = {
  general: "me gustaría saber un poco más sobre las clases. ¿Me contáis cómo funciona?",
  dudas: "tengo un par de dudas antes de animarme. ¿Os puedo preguntar por aquí?",
  elegirClase: "no tengo muy claro qué tipo de clase me iría mejor. ¿Me ayudáis a elegir?",
  elegirPlan: "estoy pensando en empezar, pero no sé muy bien qué plan me vendría mejor. ¿Me echáis una mano?",
  eventos: "me han llamado mucho la atención vuestros eventos. Me encantaría que me contarais un poco más.",
  visita: "me encantaría conocer el estudio y probar una clase. ¿Me contáis cómo podría empezar?",
  contacto: "quería haceros una consulta, si tenéis un momento.",
  valoracion: "me apetece probar la clase de valoración. ¿Me contáis cómo puedo reservarla?",
} as const;
