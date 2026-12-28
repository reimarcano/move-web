import { useCallback, useRef, type RefObject } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
}

/* ────────────────────────────────────────────
   Los movimientos de la página de Clases:

   1. El arco: las clases suben en curva sobre la foto de apertura.    data-arco
   2. El punto: el punto final de la frase se abre (el de la portada)
      y es el fondo de los perfiles.                                   data-punto, data-abre
   3. Las cartas: en pantallas grandes, cada gesto de rueda pasa una
      pantalla entera, y los perfiles pasan de lado.                   data-parada, data-pista
      De las reseñas a la valoración, solo lo que se mueva la rueda.   data-tope
      En el móvil manda el dedo: los perfiles se deslizan uno a uno.

   La fijación es `position: sticky` (CSS); ScrollTrigger pone el avance y el encaje.
   Devuelve `ir(i)`, que lleva la página hasta un perfil.
   ──────────────────────────────────────────── */

const LATERAL = "(min-width: 900px) and (min-height: 600px)";
const CON_RUEDA = "(hover: hover) and (pointer: fine)";
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function useRecorrido(ref: RefObject<HTMLElement | null>, viva: boolean, alCambiar: (perfil: number) => void) {
  const irA = useRef<(i: number) => void>(() => {});

  useGSAP(
    () => {
      const raiz = ref.current;
      if (!raiz) return;
      const uno = (selector: string) => raiz.querySelector<HTMLElement>(selector)!;
      const arco = uno("[data-arco]");
      const punto = uno("[data-punto]");
      const seccion = uno("[data-abre]");
      const escenario = uno("[data-escenario]");
      const ancla = uno("[data-ancla]");
      const pista = uno("[data-pista]");
      const ultimo = pista.children.length - 1;

      let activo = -1;
      const marcar = (avance: number) => {
        const i = Math.round(clamp01(avance) * ultimo);
        if (i !== activo) alCambiar((activo = i));
      };
      const alDeslizar = () => {
        const maximo = pista.scrollWidth - pista.clientWidth;
        if (maximo > 0) marcar(pista.scrollLeft / maximo);
      };
      const deLado = (i: number) => pista.scrollTo({ left: i * pista.clientWidth, behavior: viva ? "smooth" : "instant" });

      irA.current = deLado;
      pista.addEventListener("scroll", alDeslizar, { passive: true });
      const quitarPista = () => pista.removeEventListener("scroll", alDeslizar);
      if (!viva) return quitarPista;

      /* 1. El arco */
      gsap.fromTo(
        arco,
        { "--arco": 1 },
        { "--arco": 0, ease: "none", scrollTrigger: { trigger: arco, start: "top 55%", end: "top top", scrub: true } },
      );

      /* 2. El punto. Un solo color mientras se abre; las personas llegan al final */
      const abrir = (p: number) => {
        let clip = "none";
        if (p < 0.004) clip = "circle(0px at 50% 0px)"; // parado justo en la frase: aún no hay nada abierto
        else if (p < 1) {
          const bola = punto.getBoundingClientRect();
          const caja = escenario.getBoundingClientRect();
          const x = bola.left + bola.width / 2 - caja.left;
          const y = bola.top + bola.height / 2 - caja.top;
          const hasta = Math.hypot(Math.max(x, caja.width - x), Math.max(y, caja.height - y)) + 4;
          const radio = bola.width / 2 + (hasta - bola.width / 2) * Math.pow(p, 2.3);
          clip = `circle(${radio.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
        }
        escenario.style.clipPath = clip;
        escenario.style.setProperty("--llega", clamp01((p - 0.6) / 0.4).toFixed(3));
        seccion.dataset.abierta = String(p >= 1);
      };
      ScrollTrigger.create({
        trigger: seccion,
        start: "top top",
        end: () => `+=${ancla.offsetTop}`,
        onUpdate: (st) => abrir(st.progress),
        onRefresh: (st) => abrir(st.progress),
      });

      /* Recortadas fuera de la pantalla, el navegador no pediría las fotos hasta verlas: se piden al acercarse */
      ScrollTrigger.create({
        trigger: seccion,
        start: "top 150%",
        end: "max",
        once: true,
        onEnter: () => pista.querySelectorAll("img").forEach((foto) => (foto.loading = "eager")),
      });

      const inicioCartas = () => seccion.getBoundingClientRect().top + window.scrollY + ancla.offsetTop;

      /* 3. Las cartas */
      const mm = gsap.matchMedia();
      mm.add({ lateral: LATERAL, rueda: CON_RUEDA }, (contexto) => {
        const { lateral, rueda } = contexto.conditions as { lateral: boolean; rueda: boolean };
        if (!lateral) return;

        const html = document.documentElement;
        const suavidad = html.style.scrollBehavior;
        html.style.scrollBehavior = "auto"; // el encaje mueve el scroll fotograma a fotograma
        seccion.dataset.lateral = "true";
        pista.scrollLeft = 0;

        let viaje: gsap.core.Tween | null = null;
        /* Sigue hacia donde iba el gesto; si ya está en una carta (o la lleva la rueda), no toca nada */
        const encajar = (avance: number, st?: ScrollTrigger) => {
          const carta = avance * ultimo;
          if (viaje || Math.abs(carta - Math.round(carta)) < 0.02) return avance;
          return ((st?.direction ?? 1) > 0 ? Math.ceil(carta) : Math.floor(carta)) / ultimo;
        };

        gsap.fromTo(
          pista,
          { x: 0 },
          {
            x: () => -ultimo * escenario.clientWidth,
            ease: "none",
            /* Parado en una carta, se ve solo esa: ni un píxel de la vecina */
            modifiers: {
              x: (valor: string) => {
                const ancho = escenario.clientWidth;
                const x = parseFloat(valor);
                const justa = Math.round(x / ancho) * ancho;
                return `${Math.abs(x - justa) < 3 ? justa : x}px`;
              },
            },
            scrollTrigger: {
              trigger: ancla,
              start: "top top",
              end: () => `+=${ultimo * window.innerHeight}`,
              scrub: true,
              invalidateOnRefresh: true,
              /* Con teclado, barra o dedo también se queda siempre en una carta entera */
              snap: { snapTo: encajar, directional: false, inertia: false, delay: 0.12, duration: { min: 0.35, max: 0.7 }, ease: "power2.inOut" },
              onUpdate: (st) => marcar(st.progress),
              onRefresh: (st) => marcar(st.progress),
            },
          },
        );
        ScrollTrigger.refresh();

        let paso: gsap.core.Tween | null = null;
        const parar = () => {
          paso?.kill();
          viaje?.kill();
          viaje = null;
        };
        const viajar = (y: number, duration: number) => {
          parar();
          const pos = { y: window.scrollY };
          viaje = gsap.to(pos, {
            y,
            duration,
            ease: "power3.inOut",
            onUpdate: () => window.scrollTo({ top: pos.y, behavior: "instant" }),
            onComplete: () => (viaje = null),
          });
        };
        /* Un scroll corto que sigue a la rueda: no bloquea nada y se puede corregir a mitad */
        const acompanar = (y: number) => {
          paso?.kill();
          const pos = { y: window.scrollY };
          paso = gsap.to(pos, { y, duration: 0.45, ease: "power2.out", onUpdate: () => window.scrollTo({ top: pos.y, behavior: "instant" }) });
        };
        irA.current = (i) => viajar(Math.round(inicioCartas() + i * window.innerHeight), 1);

        /* Un gesto de rueda = una pantalla. Si alguna sección no cabe entera, solo se hace en los perfiles */
        const paradas = () => {
          const vh = window.innerHeight;
          const cartas = pista.children.length;
          const inicio = inicioCartas();
          const perfiles = Array.from({ length: cartas }, (_, i) => Math.round(inicio + i * vh));
          const fijas = [...raiz.querySelectorAll<HTMLElement>("[data-parada]")];
          const caben = [...raiz.querySelectorAll<HTMLElement>("[data-cabe]")].every((el) => el.offsetHeight <= vh + 2);
          if (!caben) return { caben, lista: perfiles };
          const tops = fijas.map((el) => Math.round(el.getBoundingClientRect().top + window.scrollY));
          return { caben, lista: [0, ...tops, ...perfiles].sort((a, b) => a - b) };
        };

        let antes = 0;
        let pico = 0;
        let ultimoGolpe = 0;
        let meta = 0;
        let descanso = 0;
        let fresco = true; // false: lo que llega es todavía la inercia del gesto anterior
        let libre = false; // el gesto en curso ya mueve la página con scroll normal
        const valoracion = uno("[data-tope]");
        const alGirar = (evento: WheelEvent) => {
          if (evento.ctrlKey || document.body.style.overflow === "hidden") return;
          if ((evento.target as Element).closest?.('[role="dialog"]')) return;
          const y = window.scrollY;
          const { caben, lista } = paradas();
          const inicio = inicioCartas();
          const enCartas = y > inicio - 4 && y < inicio + ultimo * window.innerHeight + 4;
          const deLadoGesto = Math.abs(evento.deltaX) > Math.abs(evento.deltaY);
          if (deLadoGesto && !enCartas) return;
          const delta = deLadoGesto ? evento.deltaX : evento.deltaY;
          if (!delta) return;
          const destino = delta > 0 ? lista.find((p) => p > y + 4) : lista.filter((p) => p < y - 4).pop();
          const ultima = lista[lista.length - 1];
          const sinCartas = y > ultima + 4 || (delta > 0 && y > ultima - 4) || (!caben && !enCartas);

          const ahora = performance.now();
          const hueco = evento.timeStamp - antes; // la hora del gesto: un tirón del navegador no parece una pausa
          const golpe = Math.abs(delta) * (evento.deltaMode === 1 ? 32 : 1);
          /* La inercia del trackpad sigue mandando eventos cada vez más débiles, a veces varios en uno:
             se compara la velocidad, no el tamaño. Gesto nuevo es lo que llega tras una pausa, empuja
             como al principio o repite la misma muesca (ratón) */
          const pausa = hueco > 160;
          const fuerza = pausa ? golpe : golpe * Math.min(1, 16 / Math.max(hueco, 1));
          const muesca = golpe >= 50 && golpe === ultimoGolpe && hueco > 40;
          const empuja = muesca || (fuerza >= 50 && fuerza >= pico);
          const ocupado = viaje !== null || ahora < descanso;
          if (ocupado) fresco = false;
          else if (pausa || empuja) fresco = true;
          pico = pausa ? fuerza : Math.max(pico, fuerza);
          antes = evento.timeStamp;
          ultimoGolpe = golpe;

          /* De las reseñas a la valoración no pasa nada solo: la página se mueve lo que se mueve la rueda
             y se para al llegar; para seguir hace falta otro gesto */
          const tope = Math.round(valoracion.getBoundingClientRect().top + y);
          const entre = caben && (delta > 0 ? y >= ultima - 4 && y < tope - 4 : y > ultima + 4 && y <= tope + 4);
          if (!ocupado && sinCartas && !entre && (fresco || libre)) {
            libre = true;
            return; // valoración y pie: scroll normal
          }

          evento.preventDefault();
          evento.stopImmediatePropagation(); // useScrollSereno no interviene
          if (ocupado || (!fresco && !(entre && libre))) return;
          if (entre) {
            const hasta = gsap.utils.clamp(ultima, tope, (paso?.isActive() ? meta : y) + Math.sign(delta) * golpe * 1.2);
            libre = hasta > ultima && hasta < tope;
            if (!libre) fresco = false;
            if (hasta !== meta || !paso?.isActive()) acompanar((meta = hasta));
            return;
          }
          if (sinCartas || destino === undefined) return;
          fresco = false;
          libre = false;
          const abriendo = Math.min(y, destino) < inicio - 4 && Math.max(y, destino) >= inicio - 4 && Math.max(y, destino) <= inicio + 4;
          const duracion = abriendo ? 1.25 : 0.95;
          descanso = ahora + duracion * 1000 + 60;
          viajar(destino, duracion);
        };

        if (rueda) window.addEventListener("wheel", alGirar, { passive: false, capture: true });
        window.addEventListener("pointerdown", parar);
        window.addEventListener("keydown", parar);
        return () => {
          parar();
          window.removeEventListener("wheel", alGirar, { capture: true });
          window.removeEventListener("pointerdown", parar);
          window.removeEventListener("keydown", parar);
          html.style.scrollBehavior = suavidad;
          delete seccion.dataset.lateral;
          irA.current = deLado;
        };
      });

      /* Con el tabulador se puede llegar a los perfiles sin que el punto se haya abierto */
      const alEnfocar = (evento: FocusEvent) => {
        const destino = evento.target as HTMLElement;
        if (!destino.matches(":focus-visible")) return;
        const inicio = inicioCartas();
        const lateral = seccion.dataset.lateral === "true";
        const final = inicio + (lateral ? ultimo * window.innerHeight : 0);
        const perfil = [...pista.children].findIndex((hijo) => hijo.contains(destino));
        if (perfil >= 0 && lateral) window.scrollTo({ top: inicio + perfil * window.innerHeight, behavior: "instant" });
        else if (window.scrollY < inicio || window.scrollY > final + 80) window.scrollTo({ top: Math.ceil(inicio), behavior: "instant" });
      };
      seccion.addEventListener("focusin", alEnfocar);

      /* Los movimientos cambian el alto de la página: quien llega con un enlace directo se recoloca */
      if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });

      return () => {
        quitarPista();
        mm.revert();
        seccion.removeEventListener("focusin", alEnfocar);
        escenario.style.clipPath = "";
        escenario.style.removeProperty("--llega");
        delete seccion.dataset.abierta;
      };
    },
    { dependencies: [viva], scope: ref, revertOnUpdate: true },
  );

  return useCallback((i: number) => irA.current(i), []);
}
