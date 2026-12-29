import { useEffect, useMemo, useRef, useState } from "react";
import type { FotoProfunda, LaminaEstudio } from "../data/estudio";
import { usePrefersReducedMotion } from "../hooks/useMediaQuery";
import { crearProfundidad, type Columna } from "../lib/profundidad";

/* ────────────────────────────────────────────
   Galería de la portada de Nuestro estudio
   Una cuadrícula de fotos y láminas de texto que sube sola muy despacio, con cada columna a una
   distancia. El scroll de la página recorre las fotos y también se pueden arrastrar. El movimiento
   vive en lib/profundidad.ts y el orden de las piezas, en `columnasEstudio` (data/estudio.ts).
   ──────────────────────────────────────────── */

type Props = {
  fotos: Record<string, FotoProfunda>;
  laminas: Record<string, LaminaEstudio>;
  columnas: Record<string, Columna>;
  etiqueta: string;
};

const FORMA_LAMINA = 0.74;

export default function GaleriaProfunda({ fotos, laminas, columnas, etiqueta }: Props) {
  const seccion = useRef<HTMLElement>(null);
  const escena = useRef<HTMLUListElement>(null);
  const [lista, setLista] = useState(false);
  const reducido = usePrefersReducedMotion();

  useEffect(() => {
    const quitar = crearProfundidad(seccion.current!, escena.current!, columnas, reducido);
    setLista(true);
    return quitar;
  }, [columnas, reducido]);

  const piezas = useMemo(() => {
    const vistas = new Set<string>();
    return Object.entries(columnas).flatMap(([columna, { piezas }]) =>
      piezas.map((id, i) => {
        const repetida = vistas.has(id);
        vistas.add(id);
        return { id, columna, clave: `${columna}${i}`, repetida };
      }),
    );
  }, [columnas]);

  return (
    <section ref={seccion} className={`hondo ${lista ? "is-lista" : ""}`} aria-label={etiqueta} data-libre>
      <ul ref={escena} className="hondo__escena">
        {piezas.map(({ id, columna, clave, repetida }) => {
          const lamina = laminas[id];
          if (lamina)
            return (
              <li
                key={clave}
                data-columna={columna}
                data-forma={FORMA_LAMINA}
                data-lamina={id}
                className={`hondo__lamina hondo__lamina--${lamina.tono}`}
              >
                <h2>
                  {lamina.titulo} <em>{lamina.enfasis}</em>
                </h2>
                <p>{lamina.texto}</p>
              </li>
            );
          const foto = fotos[id];
          return (
            <li key={clave} data-columna={columna} data-forma={foto.forma} aria-hidden={repetida || undefined}>
              <img
                src={foto.src}
                alt={repetida ? "" : foto.alt}
                style={{ objectPosition: foto.encuadre }}
                decoding="sync" // con "async", Chrome a veces deja en blanco la que entra en pantalla
                draggable={false}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
