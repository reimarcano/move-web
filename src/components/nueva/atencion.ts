/* El guion corto del Reformer: baja con la página, se posa y de una máquina salen cuatro. Ahí termina.
   Usa la misma escena que hoy (reformer3d/escena.ts): aquí solo cambia lo que hace y cuándo.

   El tiempo se mide en pantallas de scroll desde que el apartado llega arriba (0). Asoma en −1. */

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { perseguir } from "../../lib/inercia";
import { trazar } from "../reformer3d/curva";
import { FILA } from "../reformer3d/guion";
import { crearPose, type Pose } from "../reformer3d/pose";

type Plano = Partial<Omit<Pose, "sale" | "carro">>;
type Formato = "apaisado" | "vertical" | "corto";

/** Pantallas que el apartado se queda quieto. Las mismas que --quieto en nueva.css */
export const QUIETO: Record<Formato, number> = { apaisado: 0.5, vertical: 0.35, corto: 0.35 };

const POSADA = { vuela: 0, cabecea: 0, ladea: 0, vira: 0 };

const apaisado = {
  asoma: { giro: -66, alto: 9, lejos: 6.4, x: 0, y: 0.7, z: 0, aLado: 0.36, arriba: 0.62, vuela: 0.34, cabecea: 24, ladea: -3, vira: 36 },
  baja: { giro: -60, alto: 14, lejos: 6.8, x: 0, y: 0.6, z: 0, aLado: 0.4, arriba: 0.1, vuela: 0.3, cabecea: 13, ladea: -7, vira: 14 },
  cuatro: { giro: -52, alto: 21, lejos: 12, x: 0, y: 0.4, z: 0.62, aLado: 0.385, arriba: -0.04 },
};
const vertical = {
  asoma: { giro: -64, alto: 11, lejos: 8, x: 0, y: 0.7, z: 0, aLado: 0, arriba: 0.62, vuela: 0.34, cabecea: 40, ladea: -4, vira: 30 },
  baja: { giro: -58, alto: 18, lejos: 8, x: 0, y: 0.6, z: 0, aLado: 0, arriba: 0.3, vuela: 0.3, cabecea: 22, ladea: -9, vira: 12 },
  cuatro: { giro: -70, alto: 30, lejos: 12.4, x: 0, y: 0.3, z: 0.62, aLado: 0, arriba: 0.24 },
};
const corto = { asoma: { ...vertical.asoma, lejos: 9 }, baja: { ...vertical.baja, lejos: 9.4 }, cuatro: { ...vertical.cuatro, lejos: 15.5, arriba: 0.3 } };
const PLANOS: Record<Formato, Record<"asoma" | "baja" | "cuatro", Plano>> = { apaisado, vertical, corto };

export function moverAtencion(tl: gsap.core.Timeline, pose: Pose, formato: Formato) {
  const { asoma, baja, cuatro } = PLANOS[formato];
  const fin = 1 + QUIETO[formato];
  Object.assign(pose, crearPose(asoma));
  const carro = (i: number, metros: number, desde: number, hasta: number) =>
    tl.to(pose.carro, { [i]: metros, duration: hasta - desde, ease: "sine.inOut" }, desde + 1);

  carro(0, 0.16, -1, -0.3);
  carro(0, 0, -0.3, 0);
  /* La que va más lejos sale la primera: así ninguna atraviesa a otra */
  [3, 2, 1].forEach((i, n) => tl.to(pose.sale, { [i]: 1, duration: 0.36, ease: "sine.out" }, 0.9 + n * 0.07));
  /* Las cuatro trabajan, cada una a su tiempo */
  FILA.forEach((_, i) => {
    const t = 0.3 + i * 0.08;
    carro(i, 0.4, t, t + 0.4);
    carro(i, 0, t + 0.4, t + 0.85);
  });

  const camina = trazar<Pose>([
    [-1, asoma],
    [-0.42, baja],
    [-0.08, POSADA],
    [0.2, cuatro],
    [fin, { ...cuatro, giro: cuatro.giro! + 7 }],
  ]);
  const reloj = { s: -1 };
  tl.to(reloj, { s: fin, duration: fin + 1, ease: "none", onUpdate: () => void Object.assign(pose, camina(reloj.s)) }, 0);
}

const PESO = 0.22; // segundos que tarda, más o menos, en alcanzar al dedo

export function montarAtencion(seccion: HTMLElement, pose: Pose, alMover: () => void) {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const pantallas = gsap.matchMedia();
  const crea = (formato: Formato) => () => {
    const tl = gsap.timeline({ paused: true });
    moverAtencion(tl, pose, formato);
    const maquina = { va: 0, veloz: 0 };
    let [meta, enMarcha] = [0, false];
    const persigue = (_: number, ms: number) => {
      perseguir(maquina, meta, PESO, ms);
      if (Math.abs(maquina.va - meta) < 0.0004 && Math.abs(maquina.veloz) < 0.004) {
        maquina.va = meta;
        maquina.veloz = 0;
        enMarcha = false;
        gsap.ticker.remove(persigue);
      }
      tl.time(maquina.va);
      alMover();
    };
    const mira = (st: ScrollTrigger) => {
      meta = st.progress * tl.duration();
      if (!enMarcha) gsap.ticker.add(persigue);
      enMarcha = true;
    };
    ScrollTrigger.create({ trigger: seccion, start: "top bottom", end: "bottom top", onUpdate: mira, onRefresh: mira });
    alMover();
    return () => gsap.ticker.remove(persigue);
  };
  pantallas.add("(orientation: landscape)", crea("apaisado"));
  pantallas.add("(orientation: portrait) and (min-height: 700.02px)", crea("vertical"));
  pantallas.add("(orientation: portrait) and (max-height: 700px)", crea("corto"));
  return () => pantallas.revert();
}
