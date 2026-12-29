import { bonosPrivados, planesGrupales } from "./planes";

/* Contenido de la página de Clases. Los precios salen de planes.ts: si cambian allí, cambian aquí */

export const FORMATOS = {
  grupo: {
    dato: "Máximo cuatro personas, 50 minutos",
    texto: "Somos pocos en sala para poder verte, corregirte y ajustar cada ejercicio a tu nivel.",
    precio: `Desde ${planesGrupales[0].precio} € al mes`,
    alt: "Cuatro alumnas elevan la cadera a la vez, cada una en su Reformer",
  },
  privada: {
    dato: "Uno a uno, 50 minutos",
    texto: "Una instructora solo para ti, que te corrige en cada gesto y adapta la sesión a tu cuerpo.",
    precio: `${bonosPrivados[0].nombre}, ${bonosPrivados[0].precio} €`,
    alt: "Una alumna abre los brazos con las correas del Reformer junto a la ventana",
  },
};

export interface Perfil {
  id: string;
  /* El que se lee en su franja */
  nombre: string;
  /* Lo que se añade al nombre con la franja abierta */
  apellido?: string;
  /* Qué aporta el Pilates, en tres frases sin explicaciones.
     Nunca un resultado prometido (rendimiento, dolor, lesiones, parto) */
  trabajo: string[];
  alt: string;
  /* Encuadre, en fracciones de la foto: qué queda en el centro con la franja cerrada y con la
     franja abierta, y a qué altura está la cara (franjas del móvil) */
  foco: number;
  focoAbierta: number;
  cara: number;
}

/* La foto está en public/assets/clases/actividad-<id>-*.webp (scripts/actividades-clases.py) */
export const PERFILES: Perfil[] = [
  {
    id: "running",
    nombre: "Running",
    trabajo: ["Fortalece tu core", "Estabiliza tu zancada", "Moviliza tus tobillos"],
    alt: "Mujer corriendo en plena zancada",
    foco: 0.51,
    focoAbierta: 0.47,
    cara: 0.24,
  },
  {
    id: "ciclo",
    nombre: "Ciclismo",
    trabajo: ["Abre tu pecho", "Moviliza tus caderas", "Fortalece tu espalda"],
    alt: "Hombre con casco sobre una bicicleta de carretera",
    foco: 0.51,
    focoAbierta: 0.5,
    cara: 0.21,
  },
  {
    id: "padel",
    nombre: "Pádel",
    trabajo: ["Fortalece tus piernas", "Controla tus giros", "Mejora tu estabilidad lateral"],
    alt: "Hombre agachado en una volea baja de pádel",
    foco: 0.42,
    focoAbierta: 0.46,
    cara: 0.25,
  },
  {
    id: "tenis",
    nombre: "Tenis",
    trabajo: ["Estabiliza tus hombros", "Mejora tu rotación", "Coordina cadera y tronco"],
    alt: "Mujer golpeando un revés a dos manos",
    foco: 0.44,
    focoAbierta: 0.6,
    cara: 0.24,
  },
  {
    id: "golf",
    nombre: "Golf",
    trabajo: ["Amplía tu rotación", "Estabiliza tu pelvis", "Gana control en tu swing"],
    alt: "Mujer al final de un swing de golf",
    foco: 0.47,
    focoAbierta: 0.43,
    cara: 0.21,
  },
  {
    id: "fuerza",
    nombre: "Fuerza",
    apellido: " / Gimnasio",
    trabajo: ["Gana movilidad", "Mejora tu estabilidad", "Afina tu control muscular"],
    alt: "Hombre levantando una pesa rusa con las piernas flexionadas",
    foco: 0.5,
    focoAbierta: 0.53,
    cara: 0.27,
  },
  {
    id: "oficina",
    nombre: "Oficina",
    trabajo: ["Mejora tu postura", "Libera tensión cervical", "Recupera movilidad"],
    alt: "Hombre trabajando con el portátil en su escritorio",
    foco: 0.38,
    focoAbierta: 0.5,
    cara: 0.26,
  },
  {
    id: "senior",
    nombre: "Senior",
    trabajo: ["Mantén tu fuerza", "Mejora tu equilibrio", "Preserva tu autonomía"],
    alt: "Dos mujeres y un hombre mayores de 60, abrazados y sonrientes",
    foco: 0.5,
    focoAbierta: 0.5,
    cara: 0.24,
  },
  {
    id: "embarazo",
    nombre: "Embarazo",
    trabajo: ["Fortalece tu espalda", "Trabaja tu suelo pélvico", "Conecta con tu respiración"],
    alt: "Mujer embarazada caminando con una mano sobre el vientre",
    foco: 0.49,
    focoAbierta: 0.49,
    cara: 0.22,
  },
  {
    id: "postparto",
    nombre: "Postparto",
    trabajo: ["Reconecta con tu abdomen", "Trabaja tu suelo pélvico", "Recupérate paso a paso"],
    alt: "Mujer de pie con su bebé en brazos",
    foco: 0.5,
    focoAbierta: 0.5,
    cara: 0.26,
  },
  {
    id: "menopausia",
    nombre: "Menopausia",
    trabajo: ["Trabaja tu fuerza muscular", "Mejora tu equilibrio", "Moviliza tus articulaciones"],
    alt: "Mujer de mediana edad, de pie y sonriente, con ropa de deporte",
    foco: 0.49,
    focoAbierta: 0.49,
    cara: 0.23,
  },
];

/* Cómo es estar en el estudio, en palabras de los alumnos. `frase` es un fragmento literal de su
   reseña (`id`, en resenas.ts) distinto del que destaca la portada; las *cursivas* son nuestras */
export const TESTIMONIOS = [
  { id: "stephanie", frase: "Es un lugar muy ameno, con una decoración y un ambiente que transmiten *una paz increíble desde que entras*." },
  { id: "eriko", frase: "…está consiguiendo que verdaderamente me gusten y disfrute de las clases de pilates, haciendo que *se me pase la hora volando*." },
  { id: "alejandra", frase: "…*conectando el cuerpo con la mente*, y trabajando cada músculo de manera consciente." },
];
