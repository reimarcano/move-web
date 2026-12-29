/* ────────────────────────────────────────────
   Profundidad: una cuadrícula de columnas que sube muy despacio ante una cámara.

   Todas las columnas se ven igual de anchas y con la misma separación, pero cada una está a una
   distancia (`z`): las cercanas se mueven algo más que las lejanas. Lo que sale por un borde vuelve
   por el opuesto, siempre fuera de la vista. En horizontal hay más columnas de las que se ven.

   Parte de "3D Infinite Gallery · Depth" (Framer): misma cuadrícula y dirección, la mitad de velocidad.
   ──────────────────────────────────────────── */

/* `z`: px detrás del plano de la pantalla. `laminaAlta`: puesto de su lámina en pantallas altas para el ancho
   de sus columnas, donde caben más piezas y las láminas tienen que ir más separadas */
export type Columna = { z: number; piezas: string[]; laminaAlta?: number };

const FOCO = 1200; // px de la cámara a la pantalla: el `perspective` del CSS
const DERIVA = 12; // px/s en primer plano (la referencia va a 24)
const FRENO = 3; // cuánto se frena al soltar
const VUELTA = 0.7; // y lo que tarda en volver a moverse sola
const CURSOR = 22; // px que se aparta la cuadrícula con el cursor en el borde
const GIRO = 1.1; // grados que se inclina el espacio, como mucho
const RITMO_X = 7; // de lado responden todas a la vez, para no abrir la cuadrícula
const SCROLL = 0.12; // px que sube lo cercano por cada px de página al llegar y al irse; fija en pantalla, 1
const MARGEN = 50; // el recorrido acaba un poco antes de centrar la última lámina: la deriva pone el resto
const AVANCE = 24; // px que se acerca la cámara mientras se recorre la galería
/* Columnas a la vista y separación (24 px en la referencia) según el ancho de la galería */
const rejilla = (ancho: number) =>
  ancho < 600 ? { vistas: 2, hueco: 12 } : ancho < 1000 ? { vistas: 3, hueco: 16 } : { vistas: 4, hueco: 24 };

type Pieza = { el: HTMLElement; columna: number; y: number; alto: number; visible: boolean | null };
type Estado = { x: number; y: number; sitio: number; periodo: number; escala: number; ritmo: number; z: number };

const envolver = (v: number, periodo: number) => v - periodo * Math.round(v / periodo);
const acercar = (dt: number, ritmo: number) => 1 - Math.exp(-dt * ritmo);

/* En la escena, cada pieza lleva `data-columna`, `data-forma` (ancho entre alto) y, si es de texto, `data-lamina` */
export function crearProfundidad(seccion: HTMLElement, escena: HTMLElement, columnas: Record<string, Columna>, quieta: boolean) {
  const porColumna = (id: string) => [...escena.querySelectorAll<HTMLElement>(`[data-columna="${id}"]`)];
  let piezas: Pieza[] = [];
  let estado: Estado[] = [];
  let ladoVisto = 0;
  let ancho = 0;
  let alto = 0;
  let periodoX = 0;
  let fin = 1; // scroll en el que la sección siguiente ya la tapa entera
  let tramo = [0, 0]; // y entre cuáles la galería está fija y el scroll recorre las fotos

  const meta = { x: 0, y: 0 };
  const impulso = { x: 0, y: 0 };
  const cursor = { x: 0, y: 0, metaX: 0, metaY: 0 };
  let animo = 1; // de 0 (la llevas tú) a 1 (va sola)
  let avance = 0;
  let agarrada = false;
  let reloj = 0;
  let raf = 0;
  let cerca = false;

  const medir = () => {
    ancho = seccion.clientWidth;
    alto = seccion.clientHeight;
    const siguiente = seccion.nextElementSibling;
    const situar = () => {
      fin = siguiente ? siguiente.getBoundingClientRect().top + window.scrollY : 1;
      const recorrido = siguiente ? parseFloat(getComputedStyle(siguiente).marginTop) || 0 : 0;
      tramo = [fin - alto - recorrido, fin - alto];
    };
    situar();
    const { vistas, hueco } = rejilla(ancho);
    const lado = (ladoVisto = (ancho - hueco * (vistas + 1)) / vistas);
    /* Con dos columnas a la vista, van juntas las que llevan láminas y sobran las que repiten fotos */
    const orden = Object.keys(columnas);
    if (vistas === 2) {
      orden.splice(1, 0, ...orden.splice(2, 1));
      for (const id of orden.splice(4)) for (const el of porColumna(id)) el.style.visibility = "hidden";
    }
    periodoX = orden.length * (lado + hueco);

    const datos = orden.map((id) => {
      const lista = porColumna(id);
      const puesto = columnas[id].laminaAlta;
      if (alto > lado * 2.9 && puesto !== undefined)
        lista.splice(puesto, 0, ...lista.splice(lista.findIndex((el) => el.dataset.lamina), 1));
      const altos = lista.map((el) => lado / Number(el.dataset.forma));
      return { id, lista, altos, suma: altos.reduce((t, a) => t + a + hueco, 0), mayor: Math.max(...altos) };
    });
    /* Las columnas a la misma distancia comparten periodo: así las láminas guardan siempre su separación */
    const periodos = new Map<number, number>();
    for (const { id, suma, mayor } of datos) {
      const { z } = columnas[id];
      periodos.set(z, Math.max(periodos.get(z) ?? 0, suma, alto + mayor * 1.1));
    }
    let ultima = 0; // cuánto tiene que subir la galería para que la última lámina quede centrada

    piezas = [];
    estado = datos.map(({ id, lista, altos, suma }, c) => {
      const { z } = columnas[id];
      const periodo = periodos.get(z)!;
      const escala = FOCO / (FOCO + z);
      /* Lo que falte hasta el periodo se reparte entre las fotos, para que la separación sea siempre la misma */
      const fotos = altos.reduce((t, a, i) => t + (lista[i].dataset.lamina ? 0 : a), 0);
      const estirar = 1 + (periodo - suma) / fotos;
      let y = 0;
      const nuevas = lista.map((el, i) => {
        const suAlto = el.dataset.lamina ? altos[i] : altos[i] * estirar;
        const pieza = { el, columna: c, y: y + suAlto / 2, alto: suAlto, visible: null };
        y += suAlto + hueco;
        el.style.width = `${(lado / escala).toFixed(2)}px`;
        el.style.height = `${(suAlto / escala).toFixed(2)}px`;
        return pieza;
      });
      /* Escalonadas: ninguna columna empieza a la altura de la de al lado */
      const salida = -((c * 0.381966) % 1) * (altos[0] * 0.8);
      for (const p of nuevas) {
        p.y += salida;
        if (p.el.dataset.lamina) ultima = Math.max(ultima, (p.y - alto / 2 - MARGEN) / escala);
      }
      piezas.push(...nuevas);
      return {
        x: estado[c]?.x ?? 0,
        y: estado[c]?.y ?? 0,
        sitio: hueco + lado / 2 + c * (lado + hueco) - ancho / 2,
        periodo,
        escala,
        ritmo: 3 + 8 * (escala - 0.5), // lo cercano responde antes que lo lejano
        z,
      };
    });
    seccion.parentElement?.style.setProperty("--recorrido", `${Math.max(0, Math.round(ultima - tramo[0] * SCROLL))}px`);
    situar();
  };

  /* Cuánto ha subido la galería con el scroll */
  const subida = () => {
    const pagina = Math.min(window.scrollY, fin);
    const fija = Math.min(tramo[1], Math.max(tramo[0], pagina)) - tramo[0];
    return fija + (pagina - fija) * SCROLL;
  };

  const pintar = () => {
    for (const p of piezas) {
      const c = estado[p.columna];
      const cerca = (c.escala - 0.5) * 2;
      const x = envolver(c.sitio + c.x, periodoX) - cursor.x * CURSOR;
      const y = envolver(p.y + c.y - alto / 2, c.periodo) - cursor.y * CURSOR * 0.6 * cerca;
      const visible = Math.abs(y) < (alto + p.alto) / 2 + 60 && Math.abs(x) < (ancho + ladoVisto) / 2 + 40;
      if (visible !== p.visible) p.el.style.visibility = (p.visible = visible) ? "visible" : "hidden";
      if (visible)
        p.el.style.transform = `translate(-50%, -50%) translate3d(${(x / c.escala).toFixed(2)}px, ${(y / c.escala).toFixed(2)}px, ${-c.z}px)`;
    }
    escena.style.transform = `translateZ(${(avance * AVANCE).toFixed(2)}px) rotateX(${(-cursor.y * GIRO * 0.6).toFixed(3)}deg) rotateY(${(cursor.x * GIRO).toFixed(3)}deg)`;
  };

  const fotograma = (ahora: number) => {
    raf = 0;
    if (!cerca || window.scrollY >= fin) return; // tapada o fuera de la vista: no trabaja
    const dt = Math.min(0.05, (ahora - reloj) / 1000);
    reloj = ahora;

    animo = agarrada ? 0 : animo + (1 - animo) * acercar(dt, VUELTA);
    if (!agarrada) {
      meta.x += impulso.x * dt;
      meta.y += impulso.y * dt - DERIVA * animo * dt;
      const queda = Math.exp(-dt * FRENO);
      impulso.x *= queda;
      impulso.y *= queda;
    }
    const sube = subida();
    for (const c of estado) {
      const k = acercar(dt, c.ritmo);
      c.x += (meta.x - c.x) * acercar(dt, RITMO_X);
      c.y += ((meta.y - sube) * c.escala - c.y) * k;
    }
    avance += (Math.min(1, window.scrollY / fin) - avance) * acercar(dt, 4);
    cursor.x += (cursor.metaX - cursor.x) * acercar(dt, 2.2);
    cursor.y += (cursor.metaY - cursor.y) * acercar(dt, 2.2);
    pintar();
    raf = requestAnimationFrame(fotograma);
  };

  const despertar = () => {
    if (raf || quieta || !cerca || window.scrollY >= fin) return;
    reloj = performance.now();
    raf = requestAnimationFrame(fotograma);
  };

  /* Movimiento reducido: solo se mueve si la arrastras, y sin inercia */
  const colocar = () => {
    for (const c of estado) {
      c.x = meta.x;
      c.y = meta.y * c.escala;
    }
    pintar();
  };

  /* ── Arrastre: con ratón en cualquier dirección; con el dedo, de lado (en vertical es el scroll) ── */
  let ultimo = { x: 0, y: 0, t: 0 };
  const agarrar = (e: PointerEvent) => {
    if (e.button !== 0) return;
    agarrada = true;
    impulso.x = impulso.y = 0;
    ultimo = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    seccion.setPointerCapture(e.pointerId);
    seccion.classList.add("is-agarrada");
  };
  const llevar = (e: PointerEvent) => {
    if (e.pointerType === "mouse") {
      cursor.metaX = (e.clientX / ancho) * 2 - 1;
      cursor.metaY = Math.min(1, Math.max(-1, (e.clientY / window.innerHeight) * 2 - 1));
    }
    if (!agarrada) return;
    const dx = e.clientX - ultimo.x;
    const dy = e.pointerType === "mouse" ? e.clientY - ultimo.y : 0;
    const dt = Math.max(8, e.timeStamp - ultimo.t) / 1000;
    ultimo = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    meta.x += dx;
    meta.y += dy;
    const tope = (v: number) => Math.min(800, Math.max(-800, v));
    impulso.x += (tope(dx / dt) - impulso.x) * 0.35;
    impulso.y += (tope(dy / dt) - impulso.y) * 0.35;
    if (quieta) colocar();
  };
  const soltar = (e: PointerEvent) => {
    if (!agarrada) return;
    agarrada = false;
    if (e.type === "pointercancel" || e.timeStamp - ultimo.t > 90) impulso.x = impulso.y = 0; // se paró antes de soltar
    seccion.classList.remove("is-agarrada");
  };
  const salir = () => {
    cursor.metaX = cursor.metaY = 0;
  };
  /* Trackpad de lado: mueve la galería. En vertical no se toca: la página ya recorre las fotos */
  const rodar = (e: WheelEvent) => {
    if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    meta.x -= e.deltaX;
    animo = 0;
    if (quieta) colocar();
  };

  const redimensionar = new ResizeObserver(() => {
    medir();
    pintar();
    despertar();
  });
  const mirar = new IntersectionObserver(([entrada]) => {
    cerca = entrada.isIntersecting;
    despertar();
  });

  medir();
  pintar();
  redimensionar.observe(seccion);
  if (seccion.parentElement) redimensionar.observe(seccion.parentElement); // cambia si cambia el recorrido
  mirar.observe(seccion);
  seccion.addEventListener("pointerdown", agarrar);
  seccion.addEventListener("pointermove", llevar);
  seccion.addEventListener("pointerup", soltar);
  seccion.addEventListener("pointercancel", soltar);
  seccion.addEventListener("pointerleave", salir);
  seccion.addEventListener("wheel", rodar, { passive: false });
  window.addEventListener("scroll", despertar, { passive: true });

  return () => {
    cancelAnimationFrame(raf);
    redimensionar.disconnect();
    mirar.disconnect();
    seccion.removeEventListener("pointerdown", agarrar);
    seccion.removeEventListener("pointermove", llevar);
    seccion.removeEventListener("pointerup", soltar);
    seccion.removeEventListener("pointercancel", soltar);
    seccion.removeEventListener("pointerleave", salir);
    seccion.removeEventListener("wheel", rodar);
    window.removeEventListener("scroll", despertar);
    seccion.parentElement?.style.removeProperty("--recorrido");
  };
}
