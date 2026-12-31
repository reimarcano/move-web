/* El guion del Reformer: baja con la página, se posa y de una máquina salen cuatro. Cuando el texto
   se va, las cuatro se juntan en una, que gira y cae justo sobre el Reformer de la foto del método.
   Entonces aparece la foto, con la alumna, y el 3D termina.
   Usa la misma escena que la home de siempre (reformer3d/escena.ts): aquí solo cambia lo que hace y cuándo.

   El tiempo se mide en pantallas de scroll desde que el apartado llega arriba (0). Asoma en −1. */

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { perseguir } from "../../lib/inercia";
import { trazar } from "../reformer3d/curva";
import { FILA } from "../reformer3d/guion";
import { crearPose, type Pose } from "../reformer3d/pose";
import { CARRO_FOTO, encajada, viaja, type Vista } from "./encaje";

type Formato = "apaisado" | "vertical" | "corto";

/** Pantallas que el texto se queda quieto. Las mismas que --quieto en nueva.css */
const QUIETO: Record<Formato, number> = { apaisado: 0.6, vertical: 0.45, corto: 0.45 };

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
const PLANOS = { apaisado, vertical, corto };

const acota = (v: number) => Math.min(1, Math.max(0, v));
const suave = (v: number) => 0.5 - 0.5 * Math.cos(Math.PI * acota(v));

/** Cuánto dura el viaje hasta la foto, en pantallas desde que el texto empieza a irse */
const VIAJE = 0.6;

export type Piezas = { seccion: HTMLElement; lienzo: HTMLElement; marco: HTMLElement; escenario: HTMLElement };

function moverAtencion(tl: gsap.core.Timeline, pose: Pose, formato: Formato, destino: () => { sitio: Vista; forma: number }, alPasar: (s: number) => void) {
  const { asoma, baja, cuatro } = PLANOS[formato];
  const quieto = QUIETO[formato];
  const fin = quieto + 1;
  Object.assign(pose, crearPose(asoma));
  const carro = (i: number, metros: number, desde: number, hasta: number) =>
    tl.to(pose.carro, { [i]: metros, duration: hasta - desde, ease: "sine.inOut" }, desde + 1);

  carro(0, 0.16, -1, -0.4);
  carro(0, 0, -0.4, -0.12);
  /* La que va más lejos sale la primera: así ninguna atraviesa a otra */
  [3, 2, 1].forEach((i, n) => tl.to(pose.sale, { [i]: 1, duration: 0.36, ease: "sine.out" }, 0.78 + n * 0.06));
  /* Las cuatro trabajan, cada una a su tiempo, y acaban con el carro donde está en la foto */
  FILA.forEach((_, i) => {
    const t = 0.02 + i * 0.05;
    carro(i, 0.4, t, t + 0.3);
    carro(i, CARRO_FOTO, t + 0.3, quieto + 0.12);
  });
  /* Y vuelven a ser una */
  [1, 2, 3].forEach((i, n) => tl.to(pose.sale, { [i]: 0, duration: 0.3, ease: "sine.inOut" }, 1 + quieto + n * 0.03));

  const camina = trazar<Pose>([
    [-1, asoma],
    [-0.5, baja],
    [-0.2, POSADA],
    [0.12, cuatro],
    [quieto, { ...cuatro, giro: cuatro.giro + 4 }],
    [quieto + 0.01, { ...cuatro, giro: cuatro.giro + 4 }],
  ]);
  const reloj = { s: -1 };
  const alAndar = () => {
    const { s } = reloj;
    Object.assign(pose, camina(Math.min(s, quieto)), { campo: 1 });
    if (s > quieto) {
      const { sitio, forma } = destino();
      Object.assign(pose, viaja({ ...pose }, sitio, suave((s - quieto) / VIAJE), forma));
    }
    alPasar(s - quieto);
  };
  tl.to(reloj, { s: fin, duration: fin + 1, ease: "none", onUpdate: alAndar }, 0);
  return alAndar;
}

/** Lo que se ve de cada capa. `cabe`: qué parte de la pantalla ocupa la foto. `s`: pantallas desde que el texto empieza a irse */
function capas({ lienzo, marco }: Piezas, formato: Formato, cabe: number, s: number) {
  const t = (desde: number, hasta: number) => suave((s - desde) / (hasta - desde));
  const caja = lienzo.parentElement!;
  marco.style.opacity = String(t(0.32, 0.7));
  const maquina = 1 - t(0.62, 0.86);
  caja.style.opacity = String(maquina);
  caja.style.visibility = maquina ? "visible" : "hidden";
  /* La máquina de verdad es más larga que la foto: lo que sobra se va cerrando con el marco */
  const tapa = t(0.05, 0.52);
  const hasta = 100 + (cabe * 100 - 100) * tapa;
  const borde = 22 * (1 - tapa);
  caja.style.maskImage = tapa ? `linear-gradient(to ${formato === "apaisado" ? "left" : "bottom"}, #000 ${hasta - borde}%, transparent ${hasta}%)` : "";
}

/** Un solo texto cada vez: el primero se apaga al irse. De pie, antes, porque sube por donde va a salir
    la foto. Va con el dedo, no con la máquina, que llega un poco después */
function apagaTexto(escenario: HTMLElement, formato: Formato, s: number) {
  const [desde, hasta] = formato === "apaisado" ? [0.3, 0.6] : [0.02, 0.3];
  escenario.style.opacity = String(1 - suave((s - desde) / (hasta - desde)));
}

const PESO = 0.22; // segundos que tarda, más o menos, en alcanzar al dedo

/** `alMover` dibuja la escena. Las capas no se tocan hasta `enciende`: mientras, se ve la página sin 3D */
export function montarAtencion(piezas: Piezas, pose: Pose, alMover: () => void) {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  let encendida = false;
  let repasa = () => {};
  const pantallas = gsap.matchMedia();
  const crea = (formato: Formato) => () => {
    const { marco, lienzo } = piezas;
    /* Se mide una vez por tamaño de pantalla, no en cada fotograma */
    const mide = () => ({
      sitio: encajada(marco, lienzo),
      forma: lienzo.clientWidth / lienzo.clientHeight,
      cabe: formato === "apaisado" ? marco.offsetWidth / lienzo.clientWidth : marco.offsetHeight / lienzo.clientHeight,
    });
    let medida = mide();
    let [s, meta] = [-1, 0];
    const pon = () => encendida && capas(piezas, formato, medida.cabe, s);
    const ponTexto = () => encendida && apagaTexto(piezas.escenario, formato, meta - 1 - QUIETO[formato]);
    const tl = gsap.timeline({ paused: true });
    const repinta = moverAtencion(tl, pose, formato, () => medida, (ahora) => { s = ahora; pon(); });
    repasa = () => { pon(); ponTexto(); };
    const maquina = { va: 0, veloz: 0 };
    let enMarcha = false;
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
      ponTexto();
      if (!enMarcha) gsap.ticker.add(persigue);
      enMarcha = true;
    };
    ScrollTrigger.create({
      trigger: piezas.seccion,
      start: "top bottom",
      end: () => `+=${tl.duration() * 100}%`, // una unidad del guion, una pantalla
      onUpdate: mira,
      onRefresh: (st) => {
        /* Ha cambiado el tamaño: la foto ya no está en el mismo sitio */
        medida = mide();
        repinta();
        mira(st);
      },
    });
    alMover();
    return () => gsap.ticker.remove(persigue);
  };
  pantallas.add("(orientation: landscape)", crea("apaisado"));
  pantallas.add("(orientation: portrait) and (min-height: 700.02px)", crea("vertical"));
  pantallas.add("(orientation: portrait) and (max-height: 700px)", crea("corto"));

  const limpia = () => {
    encendida = false;
    piezas.marco.style.opacity = piezas.escenario.style.opacity = "";
    piezas.lienzo.parentElement!.removeAttribute("style");
  };
  return {
    enciende() {
      encendida = true;
      repasa();
    },
    desmonta() {
      pantallas.revert();
      limpia();
    },
  };
}
