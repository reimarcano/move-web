/* Una curva suave por puntos: cada valor pasa por los suyos sin frenar en ellos ni pasarse.
   (Interpolación cúbica monótona: donde dos puntos valen lo mismo, se queda quieta.) */

type Valores = Record<string, number>;

export function trazar<T extends object>(claves: [cuando: number, valores: Partial<T>][]) {
  const canales = new Map<string, { t: number[]; v: number[] }>();
  for (const [cuando, valores] of claves) {
    for (const [nombre, valor] of Object.entries(valores as Valores)) {
      const canal = canales.get(nombre) ?? canales.set(nombre, { t: [], v: [] }).get(nombre)!;
      canal.t.push(cuando);
      canal.v.push(valor);
    }
  }
  const curvas = [...canales].map(([nombre, { t, v }]) => [nombre, curva(t, v)] as const);
  return (cuando: number) => Object.fromEntries(curvas.map(([nombre, en]) => [nombre, en(cuando)])) as Partial<T>;
}

function curva(t: number[], v: number[]) {
  const fin = t.length - 1;
  const cuesta = t.slice(1).map((_, i) => (v[i + 1] - v[i]) / (t[i + 1] - t[i]));
  const velocidad = t.map((_, i) => {
    if (i === 0 || i === fin) return cuesta[i === 0 ? 0 : fin - 1] ?? 0;
    const [a, b] = [cuesta[i - 1], cuesta[i]];
    if (a * b <= 0) return 0; // cambia de sentido o se para
    const [antes, luego] = [t[i] - t[i - 1], t[i + 1] - t[i]];
    const [p, q] = [2 * luego + antes, luego + 2 * antes];
    return (p + q) / (p / a + q / b);
  });
  return (x: number) => {
    if (x <= t[0]) return v[0];
    if (x >= t[fin]) return v[fin];
    const i = t.findIndex((otro) => otro > x) - 1;
    const largo = t[i + 1] - t[i];
    const s = (x - t[i]) / largo;
    const r = 1 - s;
    return r * r * ((1 + 2 * s) * v[i] + s * largo * velocidad[i]) + s * s * ((3 - 2 * s) * v[i + 1] - r * largo * velocidad[i + 1]);
  };
}
