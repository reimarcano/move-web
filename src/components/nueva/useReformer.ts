import { useEffect, useState, type RefObject } from "react";
import { pedirArchivos } from "../reformer3d/archivos";
import { crearPose } from "../reformer3d/pose";

/* Enciende el Reformer en 3D cuando merece la pena. Mientras no, queda la imagen.
   - Se descarga con el primer gesto (mover el ratón, tocar o bajar): no compite con la portada.
   - No se dibuja fuera de pantalla; si el teléfono retira la GPU, vuelven la imagen y la foto. */

type Navegador = Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number };

function admite3D() {
  const pedido = new URLSearchParams(window.location.search).get("reformer") ?? import.meta.env.VITE_REFORMER_3D;
  if (pedido === "no") return false; // el mismo interruptor que hoy
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (window.innerHeight < 480) return false; // un teléfono tumbado: máquina y texto no caben juntos
  const { connection, deviceMemory = 8 } = navigator as Navegador;
  if (connection?.saveData || /(^|-)[23]g$/.test(connection?.effectiveType ?? "") || deviceMemory < 3) return false;
  const prueba = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  prueba?.getExtension("WEBGL_lose_context")?.loseContext();
  return Boolean(prueba);
}

/* `imagen`: no hay 3D (o aún no se sabe). `espera`: viene de camino. `3d`: ya está */
export type Fase = "imagen" | "espera" | "3d";

type Refs = Record<"seccion" | "marco" | "escenario", RefObject<HTMLElement | null>> & { lienzo: RefObject<HTMLCanvasElement | null> };

export function useReformer({ seccion, lienzo, marco, escenario }: Refs) {
  const [fase, setFase] = useState<Fase>("imagen");

  useEffect(() => {
    let vivo = true;
    const apaga: (() => void)[] = [];
    const descarga = new AbortController();

    const enciende = async () => {
      await new Promise<void>((sigue) => {
        if (window.scrollY > 8) return sigue();
        const alGesto = { passive: true, once: true, signal: descarga.signal };
        for (const gesto of ["scroll", "pointermove", "touchstart"]) window.addEventListener(gesto, () => sigue(), alGesto);
      });
      if (!vivo || !admite3D()) return;
      setFase("espera");
      const ligero = ((navigator as Navegador).deviceMemory ?? 8) <= 4;
      const [{ crearEscena }, { montarAtencion }, archivos] = await Promise.all([
        import("../reformer3d/escena"),
        import("./atencion"),
        pedirArchivos(ligero, descarga.signal),
      ]);
      if (!vivo) return;
      const pose = crearPose();
      let mueve = () => {};
      const piezas = { seccion: seccion.current!, lienzo: lienzo.current!, marco: marco.current!, escenario: escenario.current! };
      const { enciende: enciendeCapas, desmonta } = montarAtencion(piezas, pose, () => mueve());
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
      lienzo.current!.addEventListener("webglcontextlost", () => {
        apagaEscena();
        desmonta();
        if (vivo) setFase("imagen");
      }, { once: true });
      enciendeCapas();
      setFase("3d");
      if (new URLSearchParams(window.location.search).has("reformer")) Object.assign(window, { __reformer3d: { escena, pose } });
    };
    enciende().catch(() => vivo && setFase("imagen")); // sin red o sin GPU: se queda la imagen

    return () => {
      vivo = false;
      descarga.abort();
      apaga.reverse().forEach((f) => f());
    };
  }, [seccion, lienzo, marco, escenario]);

  return fase;
}
