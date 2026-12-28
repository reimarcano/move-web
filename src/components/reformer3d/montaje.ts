/* Une el scroll de la página (ScrollTrigger) con el guion: solo mueve la pose de la máquina.
   Los textos son página normal; en móvil, al subir, se apagan antes de cruzarse con ella. */

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Orden } from "../../data/reformer3d";
import { trazar } from "./curva";
import { FILA, PLANOS, momentos, type Formato } from "./guion";
import { crearPose, type Pose } from "./pose";

/** Todo el recorrido, de −1 (asoma) a `fin`. También lo usan las imágenes fijas. */
export function moverEscena(tl: gsap.core.Timeline, pose: Pose, formato: Formato, orden: Orden = "privadas") {
  const { asoma, titulo, sola, cuatro } = PLANOS[formato];
  const m = momentos(formato);
  Object.assign(pose, crearPose(asoma));
  const carro = (i: number, metros: number, desde: number, hasta: number) =>
    tl.to(pose.carro, { [i]: metros, duration: hasta - desde, ease: "sine.inOut" }, desde + 1);

  /* De una salen cuatro. La que va más lejos sale la primera: así ninguna atraviesa a otra */
  const salen = (desde: number, cada: number, dura: number) =>
    [3, 2, 1].forEach((i, n) => tl.to(pose.sale, { [i]: 1, duration: dura, ease: "sine.out" }, desde + n * cada + 1));
  /* Y vuelven a ser una: entran al revés, la más cercana primero */
  const entran = (desde: number, cada: number, dura: number) =>
    [1, 2, 3].forEach((i, n) => tl.to(pose.sale, { [i]: 0, duration: dura, ease: "sine.in" }, desde + n * cada + 1));
  /* Las cuatro trabajan juntas, cada una a su tiempo */
  const trabajan = (desde: number) =>
    FILA.forEach((_, i) => {
      const t = desde + i * 0.09;
      carro(i, 0.4, t, t + 0.4);
      carro(i, 0, t + 0.4, t + 0.85);
    });

  /* La cámara y el vuelo son una sola curva por estos puntos: pasa por ellos sin frenar.
     Primero asoma con la hoja que sube y cruza por delante del título */
  const claves: [number, Partial<Pose>][] = [[-1, asoma], [0, titulo]];
  carro(0, 0.16, -1, 0.1);

  if (orden === "privadas") {
    /* Baja, se endereza y toca el suelo; su carro se desliza mientras se lee */
    claves.push([m.uno - 0.08, sola], [m.cambia, { ...sola, giro: sola.giro! + 5 }]);
    carro(0, 0, 0.2, 0.86);
    const medio = m.uno + (m.cambia - m.uno) * 0.55;
    carro(0, 0.42, m.uno - 0.1, medio);
    carro(0, 0, medio, m.cambia + 0.2);

    claves.push([m.dos - 0.06, cuatro], [m.fin + 0.84, { ...cuatro, giro: cuatro.giro! + 7 }]);
    salen(m.cambia + 0.26, 0.12, 0.46);
    trabajan(m.dos + 0.1);
  } else {
    /* Se posa a mitad de camino, y ya en el suelo salen de ella las otras tres */
    const { cabecea, ladea, vira, vuela, ...camara } = cuatro;
    claves.push([0.5, { cabecea, ladea, vira, vuela }], [m.uno - 0.04, camara]);
    carro(0, 0, 0.1, 0.5);
    salen(0.44, 0.09, 0.4);
    trabajan(m.uno - 0.02);

    /* Vuelven a ser una; la cámara cruza al otro lado entre un texto y el siguiente, y se acerca */
    const { aLado, ...lejos } = camara;
    claves.push([m.cambia + 0.06, { ...lejos, giro: cuatro.giro! + 5 }], [m.cambia + 0.1, { aLado }], [m.cambia + 0.72, { aLado: sola.aLado }]);
    const { aLado: _, ...cerca } = sola;
    claves.push([m.dos - 0.06, cerca], [m.fin + 0.84, { ...sola, giro: sola.giro! + 7 }]);
    entran(m.cambia + 0.02, 0.08, 0.42);
    carro(0, 0.42, m.dos - 0.08, m.dos + 0.42);
    carro(0, 0, m.dos + 0.42, m.fin + 0.5);
  }

  const reloj = { s: -1 };
  const camina = trazar<Pose>(claves);
  tl.to(reloj, { s: m.fin + 1, duration: m.fin + 2, ease: "none", onUpdate: () => void Object.assign(pose, camina(reloj.s)) }, 0);
}

const PESO = 0.28; // segundos que tarda, más o menos, en alcanzar al dedo

type Opciones = { seccion: HTMLElement; orden: Orden; pose: Pose; alMover: () => void };

export function montar({ seccion, orden, pose, alMover }: Opciones) {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true }); // la barra del navegador no reinicia nada

  const pantallas = gsap.matchMedia();
  const crea = (formato: Formato) => () => {
    const tl = gsap.timeline({ paused: true });
    moverEscena(tl, pose, formato, orden);
    if (formato !== "apaisado") {
      tl.to(seccion.querySelector(".fmt__notas"), { opacity: 0, duration: 0.18, ease: "none" }, 1.06);
      tl.to(seccion.querySelector(".fmt__formato .fmt__texto"), { opacity: 0, duration: 0.2, ease: "none" }, momentos(formato).cambia + 1.02);
    }

    /* La máquina pesa: persigue al scroll con inercia, sin cambios bruscos de velocidad */
    let [meta, va, veloz, enMarcha] = [0, 0, 0, false];
    const persigue = (_: number, ms: number) => {
      const dt = Math.min(ms, 50) / 1000;
      const w = 2 / PESO;
      const falta = va - meta;
      const freno = Math.exp(-w * dt);
      const empuje = (veloz + w * falta) * dt;
      veloz = (veloz - w * empuje) * freno;
      va = meta + (falta + empuje) * freno;
      if (Math.abs(va - meta) < 0.0004 && Math.abs(veloz) < 0.004) {
        [va, veloz, enMarcha] = [meta, 0, false];
        gsap.ticker.remove(persigue);
      }
      tl.time(va);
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
