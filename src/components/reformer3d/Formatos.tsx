import { useEffect, useRef, useState } from "react";
import type { Orden } from "../../data/reformer3d";
import { pedirArchivos } from "./archivos";
import { crearPose } from "./pose";
import "./formatos.css";

/* ────────────────────────────────────────────
   Lo que nos hace diferentes: sola o en grupo de cuatro.

   Los textos son página normal: bajan con el scroll y se paran un momento para leerse. Por
   encima, en un lienzo transparente, baja con ellos un Reformer: cruza el título, se posa y
   es una máquina en las sesiones privadas y cuatro en los grupos, en el orden que toque. Solo
   lo mueve el scroll; no hay nada que pulsar.

   Funciona por capas:
   1. imágenes: cada texto con la suya. Es lo que va en el HTML y lo que ve quien pide menos
      movimiento, ahorra datos o tiene un teléfono que no puede con el 3D.
   2. escena: la máquina en 3D sustituye a las imágenes sin que nada cambie de sitio. Se
      descarga al empezar a bajar: quien solo abre la página no gasta nada.
   ──────────────────────────────────────────── */

/* Los beneficios son los que ya cuenta la página de Clases */
const formatos = {
  sola: {
    id: "sola",
    cifra: "1:1",
    titulo: "Sesiones privadas",
    texto: "Atención personalizada, adaptada a tu ritmo, tus objetivos y tu momento vital.",
    ventajas: ["Valoración inicial completa", "Plan personalizado según tu cuerpo, nivel y objetivos", "Ajustes sesión a sesión según tu evolución"],
  },
  cuatro: {
    id: "cuatro",
    cifra: "4",
    titulo: "Máximo 4 personas",
    texto: "Grupos reducidos de máximo 4 personas para un acompañamiento cercano y consciente.",
    ventajas: ["Corrección técnica y ajustes individuales en cada clase", "Progresión adaptada a tu nivel", "Entrenamiento guiado, seguro y personalizado"],
  },
} as const;

/* Con el grupo delante, el título dice en qué nos diferenciamos y el grupo cuenta cómo se nota */
const guiones = {
  privadas: { nota: "Técnica, cuidado y sensibilidad en cada sesión de Pilates Reformer.", bloques: [formatos.sola, formatos.cuatro] },
  grupo: {
    nota: "Grupos reducidos reales, de máximo 4 personas.",
    bloques: [{ ...formatos.cuatro, texto: "Un acompañamiento cercano y consciente, con técnica, cuidado y sensibilidad en cada sesión." }, formatos.sola],
  },
};

type Conexion = { saveData?: boolean; effectiveType?: string };

/* ¿Merece la pena el 3D aquí? */
function admite3D() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (window.innerHeight < 480) return false; // un teléfono tumbado: máquina y texto no caben juntos
  const conexion = (navigator as Navigator & { connection?: Conexion }).connection;
  if (conexion?.saveData || /(^|-)[23]g$/.test(conexion?.effectiveType ?? "")) return false;
  if (((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) < 3) return false;
  const prueba = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  prueba?.getExtension("WEBGL_lose_context")?.loseContext();
  return Boolean(prueba);
}

function Imagen({ nombre }: { nombre: "titulo" | "sola" | "cuatro" }) {
  return (
    <picture className="fmt__foto">
      <source media="(orientation: portrait)" srcSet={`/assets/move-reformer-${nombre}-vertical.webp`} />
      <img src={`/assets/move-reformer-${nombre}.webp`} width={1600} height={900} alt="" loading="lazy" decoding="async" />
    </picture>
  );
}

export default function Formatos({ orden }: { orden: Orden }) {
  const { nota, bloques } = guiones[orden];
  const seccion = useRef<HTMLElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const [en3D, setEn3D] = useState(false);

  useEffect(() => {
    let vivo = true;
    const apaga: (() => void)[] = [];
    const descarga = new AbortController();

    const enciende = async () => {
      if (!admite3D()) return;
      await new Promise<void>((sigue) => {
        if (window.scrollY > 8) return sigue();
        window.addEventListener("scroll", () => sigue(), { passive: true, once: true, signal: descarga.signal });
      });
      const ligero = ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4;
      const [{ crearEscena }, { montar }, archivos] = await Promise.all([import("./escena"), import("./montaje"), pedirArchivos(ligero, descarga.signal)]);
      if (!vivo) return;
      const pose = crearPose();
      let mueve = () => {};
      const desmonta = montar({ seccion: seccion.current!, orden, pose, alMover: () => mueve() });
      apaga.push(desmonta);
      const escena = await crearEscena(lienzo.current!, pose, { ligero }, archivos);
      if (!vivo) return escena.destruye();
      mueve = escena.mueve;

      const vista = new IntersectionObserver(([e]) => escena.muestra(e.isIntersecting));
      vista.observe(seccion.current!);
      let encendida = true;
      const apagaEscena = () => {
        if (!encendida) return;
        encendida = false;
        mueve = () => {};
        vista.disconnect();
        escena.destruye();
      };
      apaga.push(apagaEscena);
      /* Si el teléfono retira la GPU, vuelven las imágenes */
      lienzo.current!.addEventListener("webglcontextlost", () => {
        apagaEscena();
        desmonta();
        if (vivo) setEn3D(false);
      }, { once: true });
      setEn3D(true);
      if (import.meta.env.DEV || new URLSearchParams(window.location.search).has("reformer")) Object.assign(window, { __reformer3d: { escena, pose } });
    };
    enciende().catch(() => {}); // sin red o sin GPU: se quedan las imágenes

    return () => {
      vivo = false;
      descarga.abort();
      apaga.reverse().forEach((f) => f());
    };
  }, [orden]);

  return (
    <section ref={seccion} className={`fmt${en3D ? " fmt--3d" : ""}`} aria-labelledby="formatos-titulo">
      <div className="fmt__aire" aria-hidden="true">
        <canvas ref={lienzo} className="fmt__lienzo" />
      </div>

      <div className="fmt__titulo">
        <Imagen nombre="titulo" />
        <h2 id="formatos-titulo">
          Lo que nos hace <em>diferentes.</em>
        </h2>
        <div className="fmt__notas">
          <h3>Atención personalizada</h3>
          <p>{nota}</p>
        </div>
      </div>

      {bloques.map((f) => (
        <div key={f.id} className={`fmt__formato fmt__formato--${f.id}`}>
          <div className="fmt__escenario">
            <span className="fmt__cifra" aria-hidden="true">{f.cifra}</span>
            <Imagen nombre={f.id} />
            <div className="fmt__texto">
              <h3>{f.titulo}</h3>
              <p>{f.texto}</p>
              <ul>
                {f.ventajas.map((v) => (
                  <li key={v}>{v}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}
