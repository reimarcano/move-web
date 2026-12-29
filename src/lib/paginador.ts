/* ────────────────────────────────────────────
   Paginador: la rueda mueve la página desde el primer instante y, al soltar, se posa
   en una carta entera. Nada se bloquea: en cualquier momento otro gesto la lleva a otro sitio.

   Las paradas son los sitios donde la página puede quedarse quieta. Un mismo gesto no cruza
   más de una, por fuerte que sea: lo que sobra de su inercia se descarta.
   ──────────────────────────────────────────── */

const SIGUE = 20; // rapidez con la que la página sigue a la rueda
const POSA = 14.5; // y con la que se posa en la carta (un tercio de segundo)
const SILENCIO = 85; // ms sin rueda: se ha soltado

/* `paradas()`: de arriba abajo. Vacío: aquí no se pagina y manda el scroll de siempre */
export function crearPaginador(paradas: () => number[]) {
  let y = 0;
  let velocidad = 0;
  let meta = 0;
  let ritmo = SIGUE;
  let raf = 0;
  let reloj = 0;
  let puesta = 0; // última posición que fijamos nosotros
  let silencio = 0;

  const mover = (ahora: number) => {
    /* Teclado, barra o dedo han movido la página: cedemos */
    if (Math.abs(window.scrollY - puesta) > 2) {
      raf = 0;
      velocidad = 0;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (ahora - reloj) / 1000));
    reloj = ahora;
    /* Muelle con amortiguación crítica: ni tirones al cambiar de destino ni rebote al llegar */
    const falta = y - meta;
    const c = velocidad + ritmo * falta;
    const e = Math.exp(-ritmo * dt);
    const nueva = meta + (falta + c * dt) * e;
    velocidad = (velocidad - c * ritmo * dt) * e;
    const pasada = falta !== 0 && Math.sign(nueva - meta) !== Math.sign(falta);
    y = nueva;
    if (pasada || (Math.abs(y - meta) < 1 && Math.abs(velocidad) < 30)) {
      y = meta;
      velocidad = 0;
    }
    window.scrollTo({ top: y, behavior: "instant" });
    puesta = window.scrollY;
    raf = y === meta ? 0 : requestAnimationFrame(mover);
  };

  const hacia = (destino: number, rapidez: number) => {
    if (!raf) {
      y = puesta = window.scrollY;
      velocidad = 0;
      reloj = performance.now() - 8;
      raf = requestAnimationFrame(mover);
    }
    meta = destino;
    ritmo = rapidez;
  };

  const callar = () => {
    clearTimeout(silencio);
    silencio = 0;
  };

  /* Llega sin pasarse, aunque venga lanzada */
  const posar = (destino: number, rapidez = POSA) => {
    callar();
    const desde = raf ? y : window.scrollY;
    const queda = Math.abs(destino - desde);
    hacia(destino, Math.min(40, Math.max(rapidez, queda > 1 && raf ? Math.abs(velocidad) / queda : 0)));
  };

  /* ── El gesto ── */
  let guia: number[] = [];
  let limites: [number, number] = [0, 0];
  let sentido = 0;
  let inicio = 0;
  let partida = 0; // desde dónde empezó
  let antes = -1e6;
  let ultimoGolpe = 0;
  let pico = 0;
  let agotado = 0; // cuándo se agotó este gesto (0: sigue vivo)
  let muesca = 0; // con ratón, lo que mide cada golpe de la rueda (0: trackpad)
  let recorrido = 0;
  let muestras: { t: number; golpe: number }[] = [];

  const media = (desde: number, hasta: number) =>
    muestras.reduce((suma, m) => (m.t > desde && m.t <= hasta ? suma + m.golpe : suma), 0) / (hasta - desde);

  const acotar = (v: number) => Math.min(limites[1], Math.max(limites[0], v));

  /* Las dos paradas que rodean un punto. Si están lejos es un tramo de lectura: ahí no se encaja */
  const vecinas = (v: number) => {
    const arriba = guia.filter((p) => p <= v + 1).pop();
    const abajo = guia.find((p) => p > v + 1);
    if (arriba === undefined || abajo === undefined || abajo - arriba > window.innerHeight * 1.1) return null;
    return [arriba, abajo] as const;
  };

  /* Al soltar: con un poco basta para pasar a la siguiente; si apenas se ha movido, vuelve */
  const soltar = () => {
    callar();
    const par = vecinas(meta);
    if (!par) return;
    const [arriba, abajo] = par;
    if (Math.abs(meta - arriba) <= 1) return posar(arriba);
    const minimo = Math.min(50, (abajo - arriba) * 0.1);
    const pasa = sentido > 0 ? meta - arriba >= minimo : abajo - meta >= minimo;
    posar(sentido > 0 === pasa ? abajo : arriba);
  };

  const alGirar = (evento: WheelEvent) => {
    if (evento.ctrlKey || document.body.style.overflow === "hidden") return;
    if ((evento.target as Element).closest?.('[role="dialog"]')) return;
    const delta = evento.deltaY;
    if (!delta || Math.abs(evento.deltaX) > Math.abs(delta)) return;

    const t = evento.timeStamp; // la hora del gesto: un tirón del navegador no parece una pausa
    const golpe = Math.abs(delta) * (evento.deltaMode === 1 ? 32 : evento.deltaMode === 2 ? window.innerHeight : 1);
    const hueco = t - antes;
    const nuevoSentido = Math.sign(delta);
    const giro = hueco > (muesca ? 180 : SILENCIO) || nuevoSentido !== sentido;
    if (giro) muestras = [];
    muestras = [...muestras.filter((m) => m.t > t - 300), { t, golpe }];

    /* Un gesto agotado revive si se vuelve a empujar: la inercia solo sabe ir a menos */
    const fuerza = media(t - 100, t);
    const empuja = t - inicio > 300 && fuerza > media(t - 250, t - 100) * 1.7 + 0.3;
    const repite = golpe >= 50 && golpe === ultimoGolpe && hueco > 40 && t - agotado > 260;
    const nuevo = giro || (agotado > 0 && (empuja || repite));
    antes = t;
    ultimoGolpe = golpe;

    if (nuevo) {
      guia = paradas();
      /* Si ya iba hacia allí, el gesto suma; si da la vuelta, parte de donde está */
      partida = raf ? (nuevoSentido === sentido ? meta : y) : window.scrollY;
      limites = [guia.filter((p) => p < partida - 2).pop() ?? partida, guia.find((p) => p > partida + 2) ?? partida];
      sentido = nuevoSentido;
      inicio = t;
      pico = 0;
      recorrido = 0;
      agotado = 0;
      muesca = golpe >= 50 ? golpe : 0;
      meta = partida;
    }

    if (!guia.length) return;

    evento.preventDefault();
    evento.stopImmediatePropagation(); // useScrollSereno no interviene
    if (agotado) return;
    /* Ratón: cada muesca es una decisión. Sale hacia la carta siguiente sin esperar a que se suelte */
    if (muesca && golpe % muesca) {
      muesca = 0; // golpes desiguales: era un trackpad que empezó fuerte
      meta = acotar(partida + sentido * recorrido);
    }
    recorrido += golpe;
    if (muesca) {
      const siguiente = limites[sentido > 0 ? 1 : 0];
      const lejos = Math.abs(siguiente - partida) > window.innerHeight * 1.1;
      const hasta = lejos ? acotar(partida + sentido * recorrido) : siguiente;
      if (hasta === siguiente) agotado = t;
      posar(hasta);
      return;
    }

    /* Trackpad: la página va con el dedo */
    const pedida = meta + sentido * golpe;
    const destino = acotar(pedida);
    if (destino !== pedida) {
      agotado = t;
      posar(destino);
      return;
    }
    hacia(destino, SIGUE);
    pico = Math.max(pico, fuerza);
    if (t - inicio > 120 && pico > 1 && fuerza < pico * 0.3) {
      agotado = t; // ya solo queda inercia: no hace falta esperar a que acabe
      soltar();
      return;
    }
    clearTimeout(silencio);
    silencio = window.setTimeout(soltar, SILENCIO);
  };

  const parar = () => {
    callar();
    cancelAnimationFrame(raf);
    raf = 0;
    velocidad = 0;
  };

  /* Lleva la página a un punto; lo que quede de rueda no la desvía */
  const ir = (destino: number) => {
    agotado = antes = performance.now();
    posar(destino);
  };

  /* Teclado: la carta siguiente o la anterior. Devuelve false si ahí manda el scroll de siempre */
  const pasar = (haciaDonde: number) => {
    const desde = raf ? meta : window.scrollY;
    const lista = paradas();
    const destino = haciaDonde > 0 ? lista.find((p) => p > desde + 2) : lista.filter((p) => p < desde - 2).pop();
    if (destino === undefined || Math.abs(destino - desde) > window.innerHeight * 1.1) return false;
    ir(destino);
    return true;
  };

  return { alGirar, parar, ir, pasar, ocupado: () => raf !== 0 || silencio !== 0 };
}
