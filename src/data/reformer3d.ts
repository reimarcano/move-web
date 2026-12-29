import { useSyncExternalStore } from "react";

/* ¿Cuenta la home «Lo que nos hace diferentes» con el Reformer en 3D?
   - Encendido para todos. Para apagarlo sin tocar código: variable de entorno VITE_REFORMER_3D=no en
     Vercel y volver a desplegar; la sección vuelve a ser la de los tres iconos.
   - Vista previa: ?reformer=… en la dirección, solo para quien la abre ("no" la apaga).
   La versión elegida es "grupo" (primero el grupo de 4, luego las privadas); "true" y "3d" son la
   misma. "privadas" es el orden contrario, guardado para comparar. */
export type Orden = "privadas" | "grupo";

const ORDENES: Record<string, Orden | null> = { true: "grupo", "3d": "grupo", grupo: "grupo", privadas: "privadas", no: null };
const REFORMER_3D = ORDENES[import.meta.env.VITE_REFORMER_3D ?? "grupo"] ?? null;

const elegida = () => {
  const pedida = new URLSearchParams(window.location.search).get("reformer") ?? "";
  return Object.hasOwn(ORDENES, pedida) ? ORDENES[pedida] : REFORMER_3D;
};

const sinCambios = () => () => {};

export const useReformer3D = () => useSyncExternalStore(sinCambios, elegida, () => REFORMER_3D);
