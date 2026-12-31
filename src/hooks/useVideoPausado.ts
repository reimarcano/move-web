import { useEffect, useState } from "react";

/* El vídeo se mueve solo: hay que poder pararlo. Con movimiento reducido o ahorro de datos
   empieza parado. Hasta saberlo (`null`) no se reproduce nada. */
export function useVideoPausado() {
  const [pausado, setPausado] = useState<boolean | null>(null);
  useEffect(() => {
    const conexion = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    setPausado(window.matchMedia("(prefers-reduced-motion: reduce)").matches || conexion?.saveData === true);
  }, []);
  return [pausado, setPausado] as const;
}
