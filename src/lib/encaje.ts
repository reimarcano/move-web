/* ────────────────────────────────────────────
   Encaje: en una página de scroll libre, la sección con [data-encaja] se queda a pantalla
   completa, como una carta. Al llegar, el gesto termina justo en ella; el siguiente la saca
   entera. Antes y después, la página sigue igual de libre.

   Con rueda o trackpad lo usa useScrollSereno, que es quien mueve la página: aquí solo se
   decide hasta dónde. Con el dedo, `encajarTactil` la acaba de colocar al soltar.
   ──────────────────────────────────────────── */

const GRANDE = "(min-width: 900px) and (min-height: 600px)";
const PAUSA = 160; // ms sin rueda: lo siguiente es otro gesto
const EMPUJON = 50; // px para salir de la sección; con menos, vuelve a su sitio
const CASI = 40; // px que le faltan para darla por llegada
const CERCA = 0.25; // si al soltar falta menos de esta parte de la pantalla, se acaba de colocar

type Tramo = { inicio: number; fin: number };

/* La sección, si cabe entera en la pantalla */
function medir(): Tramo | null {
  const seccion = document.querySelector<HTMLElement>("[data-encaja]");
  if (!seccion || !window.matchMedia(GRANDE).matches || seccion.offsetHeight > window.innerHeight + 2) return null;
  const inicio = seccion.getBoundingClientRect().top + window.scrollY;
  return { inicio, fin: inicio + seccion.offsetHeight };
}

export function crearEncaje() {
  let tramo: Tramo | null = null;
  let sentido = 0;
  let partida = 0; // desde dónde empezó el gesto
  let recorrido = 0;
  let empezo = 0;
  let antes = -1e6;
  let ultimo = 0;
  let llega = -1; // adónde ha llegado este gesto: lo que le sobre se descarta (-1: sigue vivo)
  let agotado = 0;
  let golpes: { t: number; golpe: number }[] = [];

  const fuerza = (desde: number, hasta: number) =>
    golpes.reduce((suma, g) => (g.t > desde && g.t <= hasta ? suma + g.golpe : suma), 0) / (hasta - desde);

  const acabar = (destino: number, t: number) => {
    llega = destino;
    agotado = t;
    return destino;
  };

  return {
    /** Un golpe de rueda: `desde` y `hasta` son el destino de antes y el que pide; `viaja`, si la página
        aún se mueve hacia el de antes. null: es inercia que sobra */
    ajustar(t: number, avance: number, desde: number, hasta: number, viaja: boolean): number | null {
      const golpe = Math.abs(avance);
      const hacia = Math.sign(avance);
      const hueco = t - antes;
      const vuelta = hacia !== sentido;
      if (hueco > PAUSA || vuelta) golpes = [];
      golpes = [...golpes.filter((g) => g.t > t - 300), { t, golpe }];

      let nuevo = vuelta || (llega < 0 && hueco > PAUSA);
      if (!nuevo && llega >= 0 && (!viaja || Math.abs(window.scrollY - llega) < CASI)) {
        /* Ya está colocada: cuenta soltar y repetir, empujar más fuerte o seguir girando un ratón.
           La inercia de un trackpad solo sabe ir a menos */
        const empuja = t - empezo > 300 && fuerza(t - 100, t) > fuerza(t - 250, t - 100) * 1.7 + 0.3;
        const repite = golpe >= EMPUJON && golpe === ultimo && hueco > 40 && t - agotado > 700;
        nuevo = hueco > PAUSA || empuja || repite;
      }
      antes = t;
      ultimo = golpe;
      if (nuevo) {
        tramo = medir();
        partida = desde;
        sentido = hacia;
        empezo = t;
        recorrido = 0;
        llega = -1;
      }
      if (llega >= 0) return null;
      if (!tramo) return hasta;

      recorrido += golpe;
      const { inicio, fin } = tramo;
      const baja = hacia > 0;
      const salida = baja ? fin : inicio;
      if (partida > inicio - 2 && partida < fin + 2 && Math.abs(salida - partida) > 2) {
        /* Dentro: sale entera hacia la sección vecina */
        if (recorrido >= EMPUJON) return acabar(salida, t);
        return baja ? Math.min(hasta, fin) : Math.max(hasta, inicio);
      }
      /* Viene de fuera: no se la salta */
      if (baja ? partida < inicio && hasta >= inicio : partida > fin && hasta <= inicio) return acabar(inicio, t);
      return hasta;
    },

    /** Se ha soltado la rueda con la página yendo a `destino`. Devuelve dónde debe acabar */
    soltar(destino: number): number {
      if (!tramo || llega >= 0) return destino;
      const { inicio, fin } = tramo;
      const baja = sentido > 0;
      if (destino > inicio && destino < fin) {
        if (baja) return destino - inicio < EMPUJON ? inicio : fin;
        return fin - destino < EMPUJON ? fin : inicio;
      }
      const falta = inicio - destino;
      return baja && falta > 0 && falta < window.innerHeight * CERCA ? inicio : destino;
    },
  };
}

/** Con el dedo manda el dedo: si al bajar y soltar la sección se queda a las puertas, se acaba de colocar. */
export function encajarTactil(seccion: HTMLElement) {
  let tocando = false;
  let baja = false;
  let y = window.scrollY;
  let reloj = 0;

  const colocar = () => {
    if (tocando || !baja) return;
    const falta = seccion.getBoundingClientRect().top;
    if (falta > 1 && falta < window.innerHeight * CERCA) window.scrollBy({ top: falta, behavior: "smooth" });
  };
  const esperar = () => {
    clearTimeout(reloj);
    reloj = window.setTimeout(colocar, 140);
  };
  const alMover = () => {
    if (window.scrollY !== y) baja = window.scrollY > y;
    y = window.scrollY;
    esperar();
  };
  const alTocar = (evento: TouchEvent) => {
    tocando = evento.touches.length > 0;
    esperar();
  };

  window.addEventListener("scroll", alMover, { passive: true });
  const toques = ["touchstart", "touchend", "touchcancel"] as const;
  toques.forEach((tipo) => window.addEventListener(tipo, alTocar, { passive: true }));
  return () => {
    clearTimeout(reloj);
    window.removeEventListener("scroll", alMover);
    toques.forEach((tipo) => window.removeEventListener(tipo, alTocar));
  };
}
