export const INSTAGRAM_HANDLE = "move.pilatesboutique";
export const INSTAGRAM_URL = `https://www.instagram.com/${INSTAGRAM_HANDLE}/`;

/* Galería "Sigue el movimiento" (antes del footer). Todas las fotos abren el perfil.
   Orden por carácter y color: una foto marrón de estudio editorial cada ~4 (siempre una a la vista),
   un detalle cada 3-4 entre personas, luz alternada (oscura · clara · media) y tomas parecidas
   separadas (sénior, correcciones, mancuernas). Si cambias fotos, mantén ese ritmo. */
/* foco: qué parte de la foto se conserva al recortarla en vertical (0 = izquierda, 100 = derecha). */
export type InstagramPost = { src: string; alt: string; foco?: number };

export const instagramPosts: InstagramPost[] = [
  { src: "/assets/move-instagram-01.webp", alt: "Alumna en el reformer de espaldas, sobre fondo marrón", foco: 55 },
  { src: "/assets/move-instagram-05.webp", alt: "Estiramiento de sirena sobre el reformer a contraluz", foco: 25 },
  { src: "/assets/move-instagram-08.webp", alt: "Agarre de la correa del reformer durante la clase", foco: 75 },
  { src: "/assets/move-instagram-11.webp", alt: "Pareja de alumnos sénior trabajando con correas", foco: 80 },
  { src: "/assets/move-instagram-07.webp", alt: "Sudadera con el logo de MOVE", foco: 45 },
  { src: "/assets/move-instagram-03.webp", alt: "Detalle de los muelles del reformer", foco: 20 },
  { src: "/assets/move-instagram-04.webp", alt: "Instructora corrigiendo un ejercicio con mancuernas" },
  { src: "/assets/move-instagram-06.webp", alt: "Alumnos haciendo shoulder bridge con correas en el reformer", foco: 100 },
  { src: "/assets/move-instagram-13.webp", alt: "Ejercicio en cuadrupedia sobre fondo marrón", foco: 60 },
  { src: "/assets/move-instagram-15.webp", alt: "Aro de Pilates y correctores de pies en el estudio", foco: 60 },
  { src: "/assets/move-instagram-12.webp", alt: "Instructora ajustando la postura del hombro de una alumna", foco: 90 },
  { src: "/assets/move-instagram-16.webp", alt: "Cartel de MOVE Pilates Reformer en el metro", foco: 35 },
  { src: "/assets/move-instagram-10.webp", alt: "Mano sobre la barra del reformer", foco: 40 },
  { src: "/assets/move-instagram-14.webp", alt: "Alumna sénior trabajando piernas con correas en el reformer", foco: 100 },
  { src: "/assets/move-instagram-02.webp", alt: "Alumnas charlando sobre los reformers antes de clase", foco: 0 },
  { src: "/assets/move-instagram-09.webp", alt: "Corrección personalizada a un alumno en el reformer", foco: 70 },
];
