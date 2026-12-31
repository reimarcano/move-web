/* ────────────────────────────────────────────
   Inercia: algo con peso que persigue un destino. Arranca y frena sin cambios bruscos de
   velocidad y nunca se pasa de largo (un muelle con el amortiguamiento justo).
   Cuenta el tiempo real y no los fotogramas: se mueve igual en una pantalla de 60 Hz que de 144.
   ──────────────────────────────────────────── */

export type Inercia = { va: number; veloz: number };

/** Avanza `ms` milisegundos hacia `meta`. `peso`: segundos que tarda, más o menos, en alcanzarla. */
export function perseguir(cuerpo: Inercia, meta: number, peso: number, ms: number) {
  const dt = Math.min(Math.max(ms, 0), 50) / 1000;
  const w = 2 / peso;
  const falta = cuerpo.va - meta;
  const freno = Math.exp(-w * dt);
  const empuje = (cuerpo.veloz + w * falta) * dt;
  cuerpo.veloz = (cuerpo.veloz - w * empuje) * freno;
  cuerpo.va = meta + (falta + empuje) * freno;
}
