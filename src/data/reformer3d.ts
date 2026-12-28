import { useSyncExternalStore } from "react";

/* ¿Cuenta la home «Lo que nos hace diferentes» con el Reformer en 3D?
   - Interruptor general: la variable VITE_REFORMER_3D al compilar. Sin ella la sección es la de siempre,
     con sus tres iconos. En Vercel se cambia en las variables de entorno y se vuelve a
     desplegar: no hay que tocar código.
   - Vista previa: ?reformer=… en la dirección, solo para quien la abre ("no" la apaga).
   La versión elegida es "grupo" (primero el grupo de 4, luego las privadas); "true" y "3d" son la
   misma. "privadas" es el orden contrario, guardado para comparar. */
export type Orden = "privadas" | "grupo";

const ORDENES: Record<string, Orden | null> = { true: "grupo", "3d": "grupo", grupo: "grupo", privadas: "privadas", no: null };
const REFORMER_3D = ORDENES[import.meta.env.VITE_REFORMER_3D ?? "no"] ?? null;

const elegida = () => {
  const pedida = new URLSearchParams(window.location.search).get("reformer") ?? "";
  return Object.hasOwn(ORDENES, pedida) ? ORDENES[pedida] : REFORMER_3D;
};

const sinCambios = () => () => {};

export const useReformer3D = () => useSyncExternalStore(sinCambios, elegida, () => REFORMER_3D);
