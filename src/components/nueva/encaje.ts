/* El encaje: la máquina en 3D viaja hasta caer justo encima del Reformer de la foto del método.
   La cámara de la foto se calculó a partir de las esquinas del Reformer real: vale solo para esta foto. */

import { TAN, aperturaDe } from "../reformer3d/guion";
import type { Pose } from "../reformer3d/pose";

/** Cámara de move-metodo-puente.webp. `F`: medio alto de la foto a un metro. `ancho` y `largo`, sus píxeles */
const FOTO = { giro: -90.1491, alto: 3.7681, lejos: 3.362, x: 0.448, y: 1.387, z: 0, F: 0.3729, ancho: 1333, largo: 2000 };
/** Dónde está el carro en esa foto, en metros */
export const CARRO_FOTO = 0.1044;

const CENTRO = [0.45, 0.36, 0]; // el punto de la máquina que viaja en línea recta
const RADIAN = Math.PI / 180;

export type Vista = Omit<Pose, "sale" | "carro">;

/** La cámara con la que la máquina coincide con la de la foto, según el tamaño y el recorte con que se ve */
export function encajada(marco: HTMLElement, lienzo: HTMLElement): Vista {
  const [ancho, alto] = [lienzo.clientWidth, lienzo.clientHeight];
  const [w, h] = [marco.offsetWidth, marco.offsetHeight];
  const [px, py] = getComputedStyle(marco.querySelector("img")!).objectPosition.split(" ").map((v) => parseFloat(v) / 100);
  const escala = Math.max(w / FOTO.ancho, h / FOTO.largo);
  const [fw, fh] = [FOTO.ancho * escala, FOTO.largo * escala];
  const centroX = marco.offsetLeft + (w - fw) * px + fw / 2;
  const centroY = (h - fh) * py + fh / 2; // el marco está pegado arriba
  const { giro, alto: sube, lejos, x, y, z, F } = FOTO;
  return {
    giro, alto: sube, lejos, x, y, z, vuela: 0, cabecea: 0, ladea: 0, vira: 0,
    aLado: centroX / (ancho / 2) - 1,
    arriba: 1 - centroY / (alto / 2),
    campo: (F * alto) / fh / TAN / aperturaDe(ancho / alto),
  };
}

/** En qué punto de la pantalla cae `CENTRO` con esa cámara, sin contar el desplazamiento del encuadre */
function cae(q: Vista, forma: number) {
  const [g, a] = [q.giro * RADIAN, q.alto * RADIAN];
  const f = TAN * aperturaDe(forma) * q.campo;
  const [x, y, z] = [CENTRO[0] - q.x, CENTRO[1] - q.y, CENTRO[2] - q.z];
  const hacia = Math.cos(g) * x + Math.sin(g) * z;
  const fondo = q.lejos - Math.cos(a) * hacia - Math.sin(a) * y;
  return [(Math.sin(g) * x - Math.cos(g) * z) / fondo / f / forma, (Math.cos(a) * y - Math.sin(a) * hacia) / fondo / f];
}

/** De una cámara a otra, con la máquina en línea recta por la pantalla y creciendo por igual */
export function viaja(desde: Vista, hasta: Vista, k: number, forma: number): Vista {
  const entre = (a: number, b: number) => a + (b - a) * k;
  const q = { ...desde };
  for (const c of ["giro", "alto", "x", "y", "z", "campo", "vuela", "cabecea", "ladea", "vira"] as const) q[c] = entre(desde[c], hasta[c]);
  q.lejos = Math.exp(entre(Math.log(desde.lejos * desde.campo), Math.log(hasta.lejos * hasta.campo))) / q.campo;
  const [sale, llega, ahora] = [cae(desde, forma), cae(hasta, forma), cae(q, forma)];
  q.aLado = entre(sale[0] + desde.aLado, llega[0] + hasta.aLado) - ahora[0];
  q.arriba = entre(sale[1] + desde.arriba, llega[1] + hasta.arriba) - ahora[1];
  return q;
}
