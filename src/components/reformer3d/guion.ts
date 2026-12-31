/* ────────────────────────────────────────────
   El guion: los textos bajan con la página, como siempre, y la máquina los acompaña.

   El tiempo se mide en pantallas de scroll desde que el apartado llega arriba:
     −1   asoma por debajo de la portada, inclinada, en el aire
      0   título: la máquina delante de las letras
      1   baja, se endereza y toca el suelo: se lee el primer texto
      2½  la escena ha cambiado: se lee el segundo
   Hay dos órdenes (reformer3d.ts): "privadas", de una máquina salen cuatro; y "grupo", de la
   del título salen las cuatro y después vuelven a ser una.
   Los descansos son los mismos que en formatos.css (--descanso): el texto se queda quieto ese
   trozo y la máquina ya está en su sitio.
   ──────────────────────────────────────────── */

import type { Pose } from "./pose";

export const CAMPO = 24; // grados que abarca la cámara por el lado corto de la pantalla
export const TAN = Math.tan(((CAMPO / 2) * Math.PI) / 180);

/** Cuánto se abre el encuadre según la forma de la pantalla (ancho entre alto) */
export const aperturaDe = (forma: number) => (forma < 1 ? 1 / Math.min(forma, 0.5) : Math.max(1, 16 / 9 / forma) ** 1.5);

/** `corto`: teléfonos pequeños de pie, donde el texto llega más arriba */
export type Formato = "apaisado" | "vertical" | "corto";
type Plano = Partial<Omit<Pose, "sale" | "carro">>;

/** Pantallas que cada texto se queda quieto para leerse */
export const DESCANSO: Record<Formato, number> = { apaisado: 0.6, vertical: 0.4, corto: 0.4 };

/** Cuándo pasa cada cosa, en pantallas desde que el apartado llega arriba: se lee el primer texto, cambia, se lee el segundo */
export const momentos = (formato: Formato) => {
  const d = DESCANSO[formato];
  return { uno: 1, cambia: 1 + d, dos: 2 + d, fin: 2 + 2 * d };
};

/** Sitio de cada máquina respecto a la primera, a lo ancho y en metros: sale una hacia un lado y dos hacia el otro */
export const FILA = [0, 1.25, -1.25, 2.5];

type Planos = Record<"asoma" | "titulo" | "sola" | "cuatro", Plano>;

const apaisado: Planos = {
  asoma: { giro: -66, alto: 9, lejos: 5.7, x: 0, y: 0.7, z: 0, aLado: 0.02, arriba: 0.5, vuela: 0.34, cabecea: 27, ladea: -3, vira: 40 },
  titulo: { giro: -58, alto: 15, lejos: 5.7, x: 0, y: 0.7, z: 0, aLado: 0.02, arriba: -0.4, vuela: 0.34, cabecea: 16, ladea: -9, vira: 14 },
  sola: { giro: -52, alto: 13, lejos: 6.4, x: 0, y: 0.4, z: 0, aLado: 0.36, arriba: -0.16, vuela: 0, cabecea: 0, ladea: 0, vira: 0 },
  cuatro: { giro: -40, alto: 20, lejos: 12, x: 0, y: 0.4, z: 0.62, aLado: -0.37, arriba: -0.1, vuela: 0, cabecea: 0, ladea: 0, vira: 0 },
};

const vertical: Planos = {
  asoma: { giro: -64, alto: 11, lejos: 6.4, x: 0, y: 0.7, z: 0, aLado: 0, arriba: 0.5, vuela: 0.34, cabecea: 48, ladea: -4, vira: 32 },
  titulo: { giro: -56, alto: 18, lejos: 6.1, x: 0, y: 0.7, z: 0, aLado: 0, arriba: -0.06, vuela: 0.34, cabecea: 32, ladea: -12, vira: 12 },
  sola: { giro: -50, alto: 16, lejos: 7, x: 0, y: 0.4, z: 0, aLado: 0, arriba: 0.3, vuela: 0, cabecea: 0, ladea: 0, vira: 0 },
  cuatro: { giro: -74, alto: 32, lejos: 11, x: 0, y: 0.3, z: 0.62, aLado: 0, arriba: 0.3, vuela: 0, cabecea: 0, ladea: 0, vira: 0 },
};

const corto: Planos = {
  ...vertical,
  titulo: { ...vertical.titulo, lejos: 6.8, arriba: -0.04 },
  sola: { ...vertical.sola, lejos: 7.6, arriba: 0.5 },
  cuatro: { ...vertical.cuatro, lejos: 13.6, arriba: 0.54 },
};

export const PLANOS: Record<Formato, Planos> = { apaisado, vertical, corto };
