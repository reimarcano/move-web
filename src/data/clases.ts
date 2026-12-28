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

export type Tono = "marron" | "piedra" | "oliva";

export interface Perfil {
  id: string;
  /* Nombre corto, el del menú */
  nombre: string;
  /* Como en los posts: «Si eres runner…» */
  si: string;
  tono: Tono;
  /* Qué aporta el Pilates y, debajo, para qué le sirve en lo suyo. *Así* va la palabra clave, en cursiva.
     Nunca un resultado prometido (rendimiento, dolor, lesiones, parto) */
  trabajo: [que: string, cuando: string][];
  alt: string;
  /* Parte de la foto que se ve, de la cabeza hacia abajo: el resto se funde con el fondo */
  visto: number;
  ancho: number;
  alto: number;
}

/* La persona está en public/assets/clases/recorte-<id>.webp (scripts/recortes-clases.py) */
export const PERFILES: Perfil[] = [
  {
    id: "running",
    nombre: "Running",
    si: "Si eres runner",
    tono: "marron",
    trabajo: [
      ["Fortalece tu *core*", "El centro que sostiene cada zancada."],
      ["Gana *estabilidad*", "Cadera, rodilla y pie alineados al apoyar."],
      ["Moviliza el *tobillo*", "Más recorrido para una pisada más cómoda."],
    ],
    alt: "Mujer corriendo en plena zancada",
    visto: 0.8,
    ancho: 837,
    alto: 1358,
  },
  {
    id: "ciclo",
    nombre: "Ciclismo",
    si: "Si montas en bici",
    tono: "piedra",
    trabajo: [
      ["Abre el *pecho*", "Compensa las horas inclinado sobre el manillar."],
      ["Libera la *cadera*", "Trabaja el recorrido que el pedaleo no usa."],
      ["Fortalece la *espalda*", "La que sostiene tu postura en las rutas largas."],
    ],
    alt: "Hombre con casco sobre una bicicleta de carretera",
    visto: 0.84,
    ancho: 626,
    alto: 1389,
  },
  {
    id: "padel",
    nombre: "Pádel",
    si: "Si juegas al pádel",
    tono: "marron",
    trabajo: [
      ["Fortalece las *piernas*", "Para bajar a por la bola y volver a salir."],
      ["Gira desde el *tronco*", "Más cuerpo y menos brazo en cada golpe."],
      ["Mejora tu *equilibrio*", "Para frenar y cambiar de dirección con control."],
    ],
    alt: "Hombre agachado en una volea baja de pádel",
    visto: 0.86,
    ancho: 1094,
    alto: 1372,
  },
  {
    id: "tenis",
    nombre: "Tenis",
    si: "Si juegas al tenis",
    tono: "oliva",
    trabajo: [
      ["Moviliza los *hombros*", "Más libertad de movimiento para sacar."],
      ["Coordina *cadera y tronco*", "La fuerza del golpe empieza en las piernas."],
      ["Equilibra *los dos lados*", "El tenis carga más uno. Aquí trabajas ambos."],
    ],
    alt: "Mujer golpeando un revés a dos manos",
    visto: 0.8,
    ancho: 982,
    alto: 1383,
  },
  {
    id: "golf",
    nombre: "Golf",
    si: "Si juegas al golf",
    tono: "marron",
    trabajo: [
      ["Gana *rotación*", "Una espalda más móvil para acompañar el swing."],
      ["Separa *cadera y hombros*", "Para que cada uno gire a su tiempo."],
      ["Mejora tu *equilibrio*", "Para terminar el golpe con los pies firmes."],
    ],
    alt: "Mujer al final de un swing de golf",
    visto: 0.78,
    ancho: 832,
    alto: 1369,
  },
  {
    id: "oficina",
    nombre: "Oficina",
    si: "Si trabajas sentado",
    tono: "oliva",
    trabajo: [
      ["Mejora tu *postura*", "Fortalece la espalda que te sostiene en la silla."],
      ["Recupera *movilidad*", "Cuello, hombros y columna, tras horas sin moverte."],
      ["Suelta *tensión*", "Estirar y respirar después de tanta pantalla."],
    ],
    alt: "Hombre trabajando con el portátil en su escritorio",
    visto: 0.94,
    ancho: 1024,
    alto: 1263,
  },
  {
    id: "senior",
    nombre: "Senior",
    si: "Si ya pasas de los 60",
    tono: "piedra",
    trabajo: [
      ["Mantén tu *fuerza*", "Para levantarte, cargar la compra o subir escaleras."],
      ["Mejora tu *equilibrio*", "Para moverte con más confianza cada día."],
      ["Conserva tu *movilidad*", "Agacharte, girarte, alcanzar un estante."],
    ],
    alt: "Dos mujeres y un hombre mayores de 60, abrazados y sonrientes",
    visto: 0.62,
    ancho: 866,
    alto: 1296,
  },
  {
    id: "embarazo",
    nombre: "Embarazo",
    si: "Si estás embarazada",
    tono: "oliva",
    trabajo: [
      ["Fortalece *espalda y piernas*", "Para acompañar un cuerpo que va cambiando."],
      ["Trabaja el *suelo pélvico*", "Con ejercicios adaptados a tu trimestre."],
      ["Respira con *calma*", "Un rato para ti y para conectar con tu cuerpo."],
    ],
    alt: "Mujer embarazada con las manos sobre el vientre",
    visto: 0.62,
    ancho: 454,
    alto: 1368,
  },
];

/* Una reseña por cualidad. `id` es el de resenas.ts: la cita es su frase destacada, literal */
export const TESTIMONIOS = [
  { id: "eriko", cualidad: "Grupos *pequeños*" },
  { id: "adriana", cualidad: "Corrección *constante*" },
  { id: "dayana", cualidad: "Contigo *en cada etapa*" },
  { id: "elvira", cualidad: "Un espacio *cuidado*" },
];
