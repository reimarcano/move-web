/* La pose: todo lo que puede cambiar en la escena en un instante. GSAP la mueve
   (montaje.ts) y Three.js la dibuja (escena.ts); ninguno sabe del otro. */

export const TOTAL = 4;

export type Pose = {
  /** Cámara: órbita alrededor de un punto. Ángulos en grados, distancias en metros. */
  giro: number;
  alto: number;
  lejos: number;
  x: number;
  y: number;
  z: number;
  /** Desplaza el encuadre en la pantalla sin girar la cámara: −1…1, de centro a borde */
  aLado: number;
  arriba: number;
  /** Cuánto abarca la cámara: 1 es lo normal; más, un objetivo más abierto y más perspectiva */
  campo: number;
  /** La primera máquina en el aire: metros sobre el suelo y grados que se inclina */
  vuela: number;
  cabecea: number;
  ladea: number;
  vira: number;
  /** Cuánto han salido de la primera las otras tres (0 = son la misma, 1 = en su sitio) */
  sale: number[];
  /** Cuánto se ha deslizado cada carro hacia los postes, en metros */
  carro: number[];
};

export const crearPose = (cambios: Partial<Pose> = {}): Pose => ({
  giro: -52, alto: 14, lejos: 7, x: 0, y: 0.4, z: 0, aLado: 0, arriba: 0, campo: 1,
  vuela: 0, cabecea: 0, ladea: 0, vira: 0, sale: [0, 0, 0, 0], carro: [0, 0, 0, 0],
  ...cambios,
});
