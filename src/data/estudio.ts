/* ────────────────────────────────────────────
   Nuestro estudio: el espacio, las clases y quién te guía.
   Todo el contenido de la página vive aquí (copy, fotos con su descripción y el mensaje
   de WhatsApp), así la página solo se ocupa de la puesta en escena.
   ──────────────────────────────────────────── */

import type { Columna } from "../lib/profundidad";
import type { Foto, Momento } from "./eventos";
import { instagramPosts } from "./instagram";
import { MENSAJES, whatsappUrl } from "./whatsapp";

const espacio = (n: number) => `/assets/${String(n).padStart(2, "0")}-move-pilates-pozuelo-900.webp`;
const instagram = (n: number): Foto =>
  instagramPosts.find((post) => post.src.includes(`-${String(n).padStart(2, "0")}.`))!;
const clase = (n: number) => `/assets/move-pilates-madrid-${String(n).padStart(2, "0")}-900.webp`;

export const APERTURA_ESTUDIO = {
  imagen: espacio(1),
  descripcion: "Sala de MOVE Pilates Boutique en Pozuelo de Alarcón con reformers de madera y luz natural del ventanal",
  antetitulo: "Nuestro estudio · Pozuelo de Alarcón",
  promesa: "Un espacio pensado con intención.",
  respuesta: "Para conectarte.",
  pie: "MOVE Pilates Boutique",
};

export const INTRO_ESTUDIO =
  "Cada detalle de MOVE está pensado para que te sientas a\u00a0gusto, en confianza y presente desde el momento en que entras.";

/* El estudio en fotos: las numeradas de la 1 a la 11 en /assets */
const fotoEspacio = (n: number, alt: string): Foto => ({ src: espacio(n), alt });
const SALA = fotoEspacio(1, APERTURA_ESTUDIO.descripcion);
const REFORMERS = fotoEspacio(2, "Reformers de madera alineados en la sala de MOVE Pilates Boutique");
const PLANTAS = fotoEspacio(3, "Plantas y luz natural en la sala de MOVE Pilates Boutique");
const RINCON = fotoEspacio(4, "Rincón con aparador, plantas y hervidor bajo el logotipo de MOVE");
const TARJETA = fotoEspacio(5, "Tarjeta de MOVE Pilates Boutique junto a una vela y eucalipto");
const ARO = fotoEspacio(6, "Aro de Pilates colgado sobre el reformer junto a una fotografía en blanco y negro");
const TOALLA = fotoEspacio(8, "Toalla y botella de agua preparadas sobre el reformer");

const VENTANAL = fotoEspacio(10, "Reformers de MOVE frente al ventanal, con un olivo y el jardín al otro lado");
const EUCALIPTO = fotoEspacio(11, "Ramas de eucalipto en primer plano bajo el logotipo de MOVE");

/* `forma`: ancho entre alto con que se muestra (aproximado: ver lib/profundidad.ts). `encuadre`: qué parte se ve al recortarla */
export type FotoProfunda = Foto & { forma: number; encuadre: string };
export type LaminaEstudio = { tono: "crema" | "piedra"; titulo: string; enfasis: string; texto: string };

/* La galería de la portada */
export const fotosProfundas: Record<string, FotoProfunda> = {
  reformers: { ...REFORMERS, forma: 0.72, encuadre: "50% 70%" },
  ventanal: { ...VENTANAL, forma: 0.76, encuadre: "50% 50%" },
  plantas: { ...PLANTAS, forma: 0.68, encuadre: "20% 50%" },
  toalla: { ...TOALLA, forma: 0.9, encuadre: "50% 75%" },
  aro: { ...ARO, forma: 0.82, encuadre: "50% 60%" },
  rincon: { ...RINCON, forma: 0.72, encuadre: "50% 40%" },
  eucalipto: { ...EUCALIPTO, forma: 0.68, encuadre: "50% 50%" },
  muelle: { src: clase(9), alt: "Detalle del muelle y la barra del reformer", forma: 0.78, encuadre: "50% 60%" },
  tarjeta: { ...TARJETA, forma: 0.8, encuadre: "50% 60%" },
  espalda: { src: clase(6), alt: "Alumna de espaldas frente al logotipo de MOVE", forma: 0.7, encuadre: "50% 40%" },
  aros: { src: clase(10), alt: "Alumnas trabajando con aro de Pilates frente al ventanal", forma: 0.9, encuadre: "50% 40%" },
  arco: { src: clase(4), alt: "Alumna en un estiramiento en arco sobre el reformer a contraluz", forma: 0.8, encuadre: "50% 80%" },
  logotipo: { ...fotoEspacio(9, "Logotipo de MOVE Pilates Boutique en la pared del estudio"), forma: 1, encuadre: "50% 45%" },
  punteria: { src: clase(11), alt: "Alumna trabajando con aro de Pilates en clase grupal", forma: 0.76, encuadre: "50% 40%" },
  barra: { ...instagram(10), alt: "Manos sobre la barra acolchada del reformer", forma: 0.95, encuadre: "50% 50%" },
  tumbada: { src: clase(14), alt: "Alumna tumbada sobre el reformer al empezar la clase", forma: 0.85, encuadre: "50% 60%" },
  linea: { src: clase(13), alt: "Alumna con las piernas en correas junto a las cortinas del estudio", forma: 0.72, encuadre: "50% 80%" },
  agarre: { ...instagram(8), alt: "Mano sujetando la correa del reformer", forma: 0.9, encuadre: "50% 50%" },
  equilibrio: { src: clase(8), alt: "Dos alumnas trabajando piernas con correas en el reformer", forma: 0.68, encuadre: "50% 70%" },
  clase: { src: clase(15), alt: "Clase en grupo de Pilates Reformer en MOVE Pozuelo", forma: 0.8, encuadre: "50% 60%" },
  puente: { src: clase(1), alt: "Instructora acompañando un ejercicio avanzado en el reformer", forma: 0.7, encuadre: "50% 60%" },
  companeras: { src: clase(2), alt: "Alumnas haciendo shoulder bridge a la vez en sus reformers", forma: 0.9, encuadre: "50% 70%" },
  grupo: { ...instagram(2), alt: "Grupo de alumnas al empezar la clase en sus reformers", forma: 1, encuadre: "50% 50%" },
  pareja: { ...instagram(11), alt: "Dos alumnos remando en el reformer", forma: 0.9, encuadre: "50% 50%" },
  correccion: { src: clase(7), alt: "Instructora corrigiendo a una alumna en un ejercicio con correas", forma: 0.72, encuadre: "50% 50%" },
  brazos: { src: clase(3), alt: "Alumna con los brazos en alto sujetando una correa", forma: 0.7, encuadre: "50% 40%" },
  correa: { src: clase(12), alt: "Alumna estirando el brazo con la correa frente al logotipo de MOVE", forma: 0.85, encuadre: "50% 35%" },
};

export const laminasEstudio: Record<string, LaminaEstudio> = {
  "lamina-grupo": {
    tono: "crema",
    titulo: "Un grupo",
    enfasis: "de cuatro.",
    texto: "Cuatro reformers para que podamos verte, escucharte y adaptar cada ejercicio a ti.",
  },
  "lamina-privada": {
    tono: "piedra",
    titulo: "Una sala",
    enfasis: "para ti.",
    texto: "En las sesiones privadas trabajamos contigo en el reformer con torre, a tu ritmo y en un espacio propio.",
  },
};

/* Las columnas, de izquierda a derecha: en ordenador se ven las cuatro primeras y el resto aparece al arrastrar.
   Van por parejas (`a` y `c`, `b` y `e`, `d` y `f`): comparten `z` y fotos, a media vuelta, para que ninguna
   coincida consigo misma en pantalla. Las láminas van pronto, una detrás de otra: el scroll llega hasta la última */
export const columnasEstudio: Record<string, Columna> = {
  a: { z: 0, piezas: ["reformers", "aros", "tumbada", "tarjeta", "lamina-privada", "punteria", "espalda", "aro", "eucalipto", "muelle", "plantas", "rincon"], laminaAlta: 6 },
  b: { z: 150, piezas: ["arco", "logotipo", "ventanal", "barra", "clase", "puente", "companeras", "grupo"] },
  c: { z: 0, piezas: ["aro", "eucalipto", "lamina-grupo", "muelle", "plantas", "rincon", "reformers", "aros", "tumbada", "tarjeta", "punteria", "espalda"] },
  d: { z: 90, piezas: ["linea", "toalla", "agarre", "equilibrio", "pareja", "correccion", "brazos", "correa"] },
  e: { z: 150, piezas: ["clase", "puente", "companeras", "grupo", "arco", "logotipo", "ventanal", "barra"] },
  f: { z: 90, piezas: ["pareja", "correccion", "brazos", "correa", "linea", "toalla", "agarre", "equilibrio"] },
};

/* El espacio en cuatro detalles (texto para buscadores) */
export const momentosEspacio: Momento[] = [
  {
    titulo: "Entrar.",
    texto: "Luz natural filtrada por las cortinas, plantas y un silencio que invita a bajar el ritmo.",
    foto: espacio(3),
    alt: "Plantas y luz natural en la sala de MOVE Pilates Boutique",
  },
  {
    titulo: "Tu reformer.",
    texto: "Reformers de madera para grupos de máximo 4 personas: espacio para moverte y atención para cada alumno.",
    foto: espacio(2),
    alt: "Reformers de madera alineados en la sala de MOVE Pilates Boutique",
  },
  {
    titulo: "Los detalles.",
    texto: "Aros, pelotas y todo lo necesario a mano, para que la sesión fluya sin interrupciones.",
    foto: espacio(6),
    alt: "Aro de Pilates y accesorios junto al reformer en MOVE",
  },
  {
    titulo: "Quedarte un momento.",
    texto: "Un rincón para un té o un vaso de agua antes y después de clase.",
    foto: espacio(4),
    alt: "Rincón con aparador, plantas y hervidor bajo el logotipo de MOVE",
  },
];

/* La galería: cada hoja, tres fotos verticales y una frase que las describe a las tres
   (si cambias una foto, que siga contando lo mismo). En el móvil se ve solo la del centro.
   La última lleva al perfil de Instagram */
export const galeriaEstudio: { titulo: string; enfasis: string; fotos: [Foto, Foto, Foto] }[] = [
  {
    /* Ejercicios, a contraluz */
    titulo: "El movimiento en",
    enfasis: "cada sesión.",
    fotos: [
      { src: clase(8), alt: "Dos alumnas trabajando piernas con correas en el reformer" },
      { src: clase(1), alt: "Instructora acompañando un ejercicio avanzado en el reformer" },
      { src: clase(4), alt: "Alumna en un estiramiento en arco sobre el reformer a contraluz" },
    ],
  },
  {
    /* Clases en grupo */
    titulo: "Grupos reducidos de",
    enfasis: "máximo 4 personas.",
    fotos: [
      { src: clase(2), alt: "Alumnas haciendo shoulder bridge a la vez en sus reformers" },
      { src: clase(15), alt: "Clase grupal de Pilates Reformer en MOVE Pozuelo" },
      { src: clase(11), alt: "Alumna trabajando con aro de Pilates en clase grupal" },
    ],
  },
  {
    /* Correcciones de la instructora */
    titulo: "La atención en",
    enfasis: "cada gesto.",
    fotos: [
      instagram(12),
      { src: clase(7), alt: "Instructora corrigiendo a una alumna en un ejercicio con correas" },
      instagram(9),
    ],
  },
  {
    /* Objetos de cerca */
    titulo: "El cuidado en",
    enfasis: "cada detalle.",
    fotos: [{ src: clase(9), alt: "Detalle del muelle y la barra del reformer" }, ARO, TOALLA],
  },
  {
    /* El estudio, sin nadie */
    titulo: "La calma en",
    enfasis: "cada pausa.",
    fotos: [PLANTAS, SALA, RINCON],
  },
  /* La comunidad */
  { titulo: "Sigue el", enfasis: "movimiento.", fotos: [instagram(7), instagram(11), instagram(2)] },
];

export const GENESIS = {
  foto: "/assets/genesis-romero-1200.webp",
  alt: "Génesis Romero, fundadora e instructora de MOVE Pilates Boutique en Pozuelo de Alarcón",
  nombre: "Génesis",
  apellido: "Romero.",
  rol: "Fundadora e instructora",
  texto:
    "Instructora y fundadora de MOVE Pilates Boutique en Pozuelo de Alarcón. Cada clase que diseña parte de una convicción: que moverse bien cambia cómo te sientes, cómo te mueves y cómo te habitas.",
  /* La misma frase que la home de siempre. Con la nueva home se lee aquí, y no allí */
  filosofia:
    "“Move no es solo un estudio de Pilates Reformer, es un refugio en Pozuelo de Alarcón diseñado con intención, sensibilidad y propósito. Un espacio donde cada detalle está pensado para invitarte a reconectar contigo.”",
};

export const WHATSAPP_VISITA = whatsappUrl(MENSAJES.visita);
