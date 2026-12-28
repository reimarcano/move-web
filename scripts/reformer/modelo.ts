/* ────────────────────────────────────────────
   Reformer de MOVE: modelo 3D propio, construido por código.
   Uso:  npx tsx scripts/reformer/modelo.ts   →  public/modelos/reformer.glb

   Medidas en metros, tomadas de la lámina multivista (planta, alzados y vista 3/4). Muelles,
   pletina, carretes y cantos de contrachapado siguen las fotos de las máquinas del estudio.
   Sin logotipos de ningún fabricante.

   Ejes: X = largo (postes en −X, barra de pies en +X), Y = alto, Z = ancho.
   Nodos: base (fija), carro (se desliza en X), muelle (el herraje de uno solo: la escena lo
   repite cinco veces y le añade la espiral, muelle.ts) y cuerdas.
   Materiales: madera, cuero, goma, acero y aro (el plástico de color de cada muelle).

   Coordenadas de textura:
   · uv   — metros reales / 6, con la veta en U. En muelle y cuerdas, U es cuánto sigue cada
            punto al carro (0 = anclado, 1 = se mueve con él).
   · uv1  — sitio de cada punto en el mapa de luz (scripts/reformer/luz.py).
   · _datos — a qué pieza pertenece (src/components/reformer3d/piezas.ts), para poder abrir la
              máquina en el aire, y si es canto de contrachapado.
   ──────────────────────────────────────────── */

import { mkdir, writeFile } from "node:fs/promises";
import { Document, NodeIO, type Material } from "@gltf-transform/core";
import { EXTMeshoptCompression, KHRMeshQuantization } from "@gltf-transform/extensions";
import { meshopt } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import * as watlas from "watlas";

const SALIDA = "public/modelos/reformer.glb";

type Nodo = "base" | "carro" | "muelle" | "cuerdas";
type Tinta = "madera" | "cuero" | "goma" | "acero" | "aro";
type Punto = [number, number, number];

const piezas: { nodo: Nodo; tinta: Tinta; geo: THREE.BufferGeometry }[] = [];
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* Azar repetible: el modelo sale idéntico en cada compilación */
let semilla = 7;
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;

/* Colores de vértice: matices dentro de un mismo material */
const NEGRO = "#1b1a1a";

/** Añade una pieza; `color` multiplica el del material. */
/* La pieza que se está construyendo */
/* A qué parte pertenece cada punto (atributo _datos) */
const PIEZA = { bastidor: 0, postes: 1, barra: 2, plataforma: 3, carro: 4, colchon: 5, hombreras: 6, cabeza: 7, muelles: 8, cuerdas: 9 } as const;
let pieza: number = PIEZA.bastidor;

/** Marca un tablero como contrachapado: sus cantos enseñan las chapas. */
function chapas(g: THREE.BufferGeometry) {
  const d = piezas.at(-1)!.geo.attributes.datos;
  for (let i = 0; i < d.count; i++) d.setY(i, 1);
  return g;
}

function pon(nodo: Nodo, tinta: Tinta, geo: THREE.BufferGeometry, color = tinta === "goma" ? NEGRO : "#ffffff") {
  const g = geo.index ? geo : mergeVertices(geo);
  const n = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  const c = new THREE.Color(color);
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 4).map((_, i) => [c.r, c.g, c.b, 1][i % 4]), 4));
  g.setAttribute("datos", new THREE.BufferAttribute(new Uint8Array(n * 4).map((_, i) => [pieza, 0, 0, 0][i % 4]), 4));
  g.clearGroups();
  piezas.push({ nodo, tinta, geo: g });
}

/** La misma pieza a los dos lados. */
const alosDos = (f: (s: 1 | -1) => void) => ([1, -1] as const).forEach(f);

/* ── Formas ── */

/** Normales que solo se promedian entre caras a menos de `angulo` radianes, con peso por área. */
function pulir(g: THREE.BufferGeometry, angulo = 0.75) {
  const s = g.index ? g.toNonIndexed() : g;
  const p = s.attributes.position;
  const caras: THREE.Vector3[] = [];
  const porPunto = new Map<string, number[]>();
  const clave = (i: number) => [p.getX(i), p.getY(i), p.getZ(i)].map((n) => Math.round(n * 2e4)).join();
  const claves: string[] = [];
  for (let i = 0; i < p.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p as THREE.BufferAttribute, i + k));
    caras.push(b.sub(a).cross(c.sub(a)));
    for (let k = 0; k < 3; k++) {
      const q = clave(i + k);
      claves.push(q);
      if (porPunto.has(q)) porPunto.get(q)!.push(i / 3);
      else porPunto.set(q, [i / 3]);
    }
  }
  const nor = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const propia = caras[Math.floor(i / 3)];
    const suma = v(0, 0, 0);
    for (const f of porPunto.get(claves[i])!) {
      if (caras[f].lengthSq() > 0 && propia.lengthSq() > 0 && propia.angleTo(caras[f]) < angulo) suma.add(caras[f]);
    }
    suma.normalize().toArray(nor, i * 3);
  }
  s.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  return mergeVertices(s, 1e-6);
}

/** Coordenadas de textura en metros: la veta corre por el eje `veta`. */
function vetear(g: THREE.BufferGeometry, veta: 0 | 1 | 2) {
  const { position: p, normal: n } = g.attributes;
  const uv = new Float32Array(p.count * 2);
  const [du, dv] = [azar() * 2.4, azar() * 2.6];
  const otros = ([0, 1, 2] as const).filter((e) => e !== veta);
  for (let i = 0; i < p.count; i++) {
    const q = [p.getX(i), p.getY(i), p.getZ(i)];
    const m = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs);
    const testa = m[veta] > 0.8;
    /* A lo ancho, el eje de la cara; en la testa la veta se ve cortada */
    const ancho = m[otros[0]] > m[otros[1]] ? otros[1] : otros[0];
    const u = testa ? q[otros[0]] * 0.12 : q[veta];
    const w = testa ? q[otros[1]] * 1.6 : q[ancho] + (ancho === otros[0] ? 0 : 0.5);
    uv.set([(u + 1.5 + du) / 6, (w + 1.2 + dv) / 6], i * 2);
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Caja de cantos suaves. */
function caja([w, h, d]: Punto, [x, y, z]: Punto, radio = 0.003, canto = 2) {
  const m = [w / 2, h / 2, d / 2];
  const r = Math.min(radio, ...m.map((n) => n * 0.96));
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const corte = (mitad: number) => {
    const c = Array.from({ length: canto + 1 }, (_, i) => -mitad + r * (1 - Math.tan((Math.PI / 4) * (1 - i / canto))));
    return [...c, ...c.map((n) => -n).reverse()];
  };
  for (let eje = 0; eje < 3; eje++) {
    const [a, b] = [(eje + 1) % 3, (eje + 2) % 3];
    const [ca, cb] = [corte(m[a]), corte(m[b])];
    for (const signo of [-1, 1]) {
      const desde = pos.length / 3;
      for (const vb of cb) {
        for (const va of ca) {
          const p = [0, 0, 0];
          p[eje] = m[eje] * signo;
          p[a] = va;
          p[b] = vb;
          const dentro = p.map((n, i) => THREE.MathUtils.clamp(n, -(m[i] - r), m[i] - r));
          const n = v(p[0] - dentro[0], p[1] - dentro[1], p[2] - dentro[2]).normalize();
          pos.push(dentro[0] + n.x * r + x, dentro[1] + n.y * r + y, dentro[2] + n.z * r + z);
          nor.push(n.x, n.y, n.z);
        }
      }
      for (let j = 0; j < cb.length - 1; j++) {
        for (let i = 0; i < ca.length - 1; i++) {
          const k = desde + j * ca.length + i;
          const [k1, k2, k3] = [k + 1, k + ca.length, k + ca.length + 1];
          if (signo > 0) idx.push(k, k1, k2, k1, k3, k2);
          else idx.push(k, k2, k1, k1, k2, k3);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/** Listón de madera con la veta por su lado más largo. */
function liston(tamano: Punto, sitio: Punto, radio = 0.003) {
  return vetear(caja(tamano, sitio, radio), tamano.indexOf(Math.max(...tamano)) as 0 | 1 | 2);
}

/** Cojín tapizado: contorno redondeado, costura a media altura y la espuma algo abombada. */
function cojin([w, h, d]: Punto, [x, y, z]: Punto, { esquina = 0.034, canto = 0.017, bombeo = 0.006 } = {}) {
  /* Perfil de fuera adentro: cuánto se mete y a qué altura */
  const perfil: [number, number][] = [[0.012, 0], [0.004, 0.0006], [0.0008, 0.004]];
  const costura = h * 0.3;
  perfil.push([0, costura - 0.004], [0.0004, costura - 0.0016], [0.0016, costura], [0.0004, costura + 0.0016], [0, costura + 0.004]);
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    perfil.push([canto * (1 - Math.cos(a)), h - canto + canto * Math.sin(a)]);
  }
  const tapa = perfil.length; // desde aquí, la cara de arriba
  for (const m of [0.006, 0.016, 0.03, 0.05, 0.08, 0.12, 0.17, 0.23]) {
    if (canto + m < Math.min(w, d) / 2 - 0.004) perfil.push([canto + m, h]);
  }
  /* La espuma sube suave desde los cuatro lados: sin pliegues en diagonal */
  const sube = (q: number, mitad: number) => 1 - (Math.min(1, Math.abs(q) / (mitad - canto)) ** 2) ** 1.6;
  const VUELTA = 7;
  const contorno = (mete: number) => {
    const r = Math.max(esquina - mete, Math.min(esquina, 0.012));
    const [a, b] = [w / 2 - mete - r, d / 2 - mete - r];
    const out: [number, number][] = [];
    for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) {
      for (let i = 0; i <= VUELTA; i++) {
        const t = (a0 + i / VUELTA) * (Math.PI / 2);
        out.push([sx * a + r * Math.cos(t), sz * b + r * Math.sin(t)]);
      }
    }
    return out;
  };
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const n = contorno(0).length;
  for (const [j, [mete, alto]] of perfil.entries()) {
    for (const [px, pz] of contorno(mete)) {
      const abomba = j >= tapa ? bombeo * sube(px, w / 2) * sube(pz, d / 2) : 0;
      pos.push(px + x, alto + abomba - h / 2 + y, pz + z);
      /* La piel dobla por el canto: la textura baja con él */
      const baja = mete < canto ? h - alto : 0;
      uv.push((px + x + 1.5 + Math.sign(px) * baja) / 6, (pz + z + 1.5 + Math.sign(pz) * baja) / 6);
    }
  }
  for (let j = 0; j < perfil.length - 1; j++) {
    for (let i = 0; i < n; i++) {
      const [k, k1] = [j * n + i, j * n + ((i + 1) % n)];
      idx.push(k, k + n, k1, k1, k + n, k1 + n);
    }
  }
  /* Tapas */
  const [abajo, arriba] = [0, (perfil.length - 1) * n];
  for (let i = 1; i < n - 1; i++) {
    idx.push(abajo, abajo + i, abajo + i + 1);
    idx.push(arriba, arriba + i + 1, arriba + i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const pulida = pulir(g, 0.9);
  /* En la cara de arriba la normal sale de la propia curva, no de los triángulos */
  const { position: p, normal: nn } = pulida.attributes;
  const altura = (px: number, pz: number) => bombeo * sube(px, w / 2) * sube(pz, d / 2);
  for (let i = 0; i < p.count; i++) {
    const [px, pz] = [p.getX(i) - x, p.getZ(i) - z];
    if (nn.getY(i) < 0.9 || Math.abs(px) > w / 2 - canto + 1e-4 || Math.abs(pz) > d / 2 - canto + 1e-4) continue;
    const e = 0.002;
    const q = v((altura(px - e, pz) - altura(px + e, pz)) / (2 * e), 1, (altura(px, pz - e) - altura(px, pz + e)) / (2 * e)).normalize();
    nn.setXYZ(i, q.x, q.y, q.z);
  }
  return pulida;
}

/** Cilindro entre dos puntos, con el canto matado. */
function barra(a: THREE.Vector3, b: THREE.Vector3, radio: number, lados = 16, mata = Math.min(radio * 0.16, 0.0012)) {
  const largo = a.distanceTo(b);
  const g = new THREE.LatheGeometry(
    [[0, 0], [radio - mata, 0], [radio, mata], [radio, largo - mata], [radio - mata, largo], [0, largo]].map(([r, y]) => new THREE.Vector2(r, y)),
    lados,
  );
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize()));
  g.translate(a.x, a.y, a.z);
  g.deleteAttribute("uv");
  return pulir(g, 0.6);
}

/** Tornillo: arandela y cabeza con hueco. `dir` apunta hacia fuera. */
function tornillo(nodo: Nodo, p: THREE.Vector3, dir: THREE.Vector3, r = 0.009) {
  pon(nodo, "acero", barra(p, p.clone().addScaledVector(dir, 0.0016), r * 1.35, 14, 0));
  pon(nodo, "acero", barra(p, p.clone().addScaledVector(dir, 0.006), r, 12, 0.0016));
  pon(nodo, "goma", barra(p.clone().addScaledVector(dir, 0.0055), p.clone().addScaledVector(dir, 0.0062), r * 0.45, 6, 0));
}

/** Perfil dibujado en XY y extruido en Z, centrado en `z`. */
function perfil(forma: THREE.Shape, ancho: number, z: number, bisel = 0.0015, curva = 12) {
  const g = new THREE.ExtrudeGeometry(forma, {
    depth: ancho - bisel * 2,
    bevelEnabled: bisel > 0,
    bevelSize: bisel,
    bevelOffset: -bisel,
    bevelThickness: bisel,
    bevelSegments: bisel > 0.006 ? 5 : 2,
    curveSegments: curva,
  });
  g.translate(0, 0, z - ancho / 2 + bisel);
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  return pulir(g);
}

const redondeado = (x: number, y: number, w: number, h: number, r: number) => {
  const f = new THREE.Shape();
  f.moveTo(x + r, y).lineTo(x + w - r, y).absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  f.lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  f.lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  f.lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return f;
};

/** Tubo que sigue una curva; `u` guarda el avance (0…1) por si la pieza se deforma. */
function tubo(puntos: THREE.Vector3[], radio: number, tramos: number, lados = 8, avance?: (t: number) => number) {
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos), tramos, radio, lados);
  const uv = g.attributes.uv;
  if (avance) for (let i = 0; i < uv.count; i++) uv.setXY(i, avance(uv.getX(i)), 0.1 + 0.8 * uv.getY(i));
  else g.deleteAttribute("uv");
  return g;
}

/** Cinta plana que sigue una curva; `cara` dice hacia dónde mira en cada punto. */
function cinta(puntos: THREE.Vector3[], ancho: number, grueso: number, tramos: number, cara: THREE.Vector3, cerrada = false) {
  const curva = new THREE.CatmullRomCurve3(puntos, cerrada);
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= tramos; i++) {
    const t = curva.getTangentAt(i / tramos);
    const alto = cara.clone().cross(t).normalize();
    const fuera = t.clone().cross(alto).normalize();
    const p = curva.getPointAt(i / tramos);
    for (const [a, b] of [[1, 0.6], [0.94, 1], [-0.94, 1], [-1, 0.6], [-1, -0.6], [-0.94, -1], [0.94, -1], [1, -0.6]]) {
      const q = p.clone().addScaledVector(alto, (a * ancho) / 2).addScaledVector(fuera, (b * grueso) / 2);
      pos.push(q.x, q.y, q.z);
    }
    if (i === tramos) break;
    for (let k = 0; k < 8; k++) {
      const [o, k2] = [i * 8, (k + 1) % 8];
      idx.push(o + k, o + k2, o + 8 + k, o + k2, o + 8 + k2, o + 8 + k);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return pulir(g);
}

/** Aro de acero. `eje` es la dirección que lo atraviesa. */
function aro(centro: THREE.Vector3, eje: THREE.Vector3, radio: number, grueso: number, lados = 22) {
  const g = new THREE.TorusGeometry(radio, grueso, 6, lados);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v(0, 0, 1), eje.clone().normalize()));
  g.translate(centro.x, centro.y, centro.z);
  g.deleteAttribute("uv");
  return g;
}

/* ── Bastidor ── */
const FUERA = 0.343; // mitad del ancho total
const BAJO = 0.19;
const ALTO = 0.353;
const MEDIO = (BAJO + ALTO) / 2;

alosDos((s) => {
  pon("base", "madera", liston([2.4, ALTO - BAJO, 0.035], [0, MEDIO, s * (FUERA - 0.0175)], 0.0035));
  /* Guía de acero en ángulo: por ahí rueda el carro */
  pon("base", "acero", caja([2.26, 0.05, 0.003], [-0.01, 0.318, s * (FUERA - 0.0368)], 0.0008, 1));
  pon("base", "acero", caja([2.26, 0.004, 0.032], [-0.01, 0.293, s * (FUERA - 0.052)], 0.001, 1));
  for (const x of [-1.02, -0.86, -0.62, -0.4, 0.81, 0.865, 0.92]) {
    pon("base", "goma", barra(v(x, 0.322, s * (FUERA - 0.0383)), v(x, 0.322, s * (FUERA - 0.041)), 0.0062, 14));
  }
  for (const x of [-1.108, 1.108]) {
    pon("base", "madera", liston([0.184, 0.1781, 0.098], [x, 0.1005, s * (FUERA - 0.0495)], 0.0035));
    pon("base", "goma", caja([0.176, 0.012, 0.09], [x, 0.0062, s * (FUERA - 0.0495)], 0.002, 1));
  }
  /* Tope interior de la guía y taco que recibe el poste */
  pon("base", "goma", caja([0.05, 0.03, 0.022], [-1.09, 0.318, s * (FUERA - 0.052)], 0.004));
  pon("base", "madera", liston([0.05, 0.15, 0.085], [-1.139, 0.262, s * 0.216], 0.003));
});

/* Testero de los postes, con el rebaje del centro */
{
  const f = new THREE.Shape();
  const w = FUERA - 0.0352;
  f.moveTo(-w, BAJO).lineTo(w, BAJO).lineTo(w, 0.333).lineTo(0.135, 0.333);
  f.bezierCurveTo(0.112, 0.333, 0.112, 0.298, 0.088, 0.298);
  f.lineTo(-0.088, 0.298).bezierCurveTo(-0.112, 0.298, -0.112, 0.333, -0.135, 0.333).lineTo(-w, 0.333).closePath();
  const g = perfil(f, 0.035, 0, 0.002, 8);
  g.rotateY(-Math.PI / 2);
  g.translate(-1.182, 0, 0);
  pon("base", "madera", vetear(g, 2));
}
/* Testero de pies y su frontal */
pon("base", "madera", liston([0.035, ALTO - BAJO, 0.6156], [1.182, MEDIO, 0]));
pon("base", "madera", liston([0.022, 0.1, 0.52], [1.2112, 0.274, 0], 0.003));

pieza = PIEZA.postes;
/* Postes: cabeza redonda y ranura para subir y bajar la polea */
const POSTE_Z = 0.222;
const POLEA_Y = 0.655;
alosDos((s) => {
  const [w, y0, y1] = [0.029, 0.13, 0.723];
  const f = new THREE.Shape();
  f.moveTo(-w + 0.003, y0).lineTo(w - 0.003, y0).lineTo(w, y0 + 0.003).lineTo(w, y1);
  f.absarc(0, y1, w, 0, Math.PI, false);
  f.lineTo(-w, y0 + 0.003).closePath();
  const ranura = new THREE.Path();
  ranura.moveTo(0.0055, 0.37).lineTo(0.0055, 0.67).absarc(0, 0.67, 0.0055, 0, Math.PI, false);
  ranura.lineTo(-0.0055, 0.37).absarc(0, 0.37, 0.0055, Math.PI, Math.PI * 2, false);
  f.holes.push(ranura);
  const g = perfil(f, 0.042, 0, 0.0035, 16);
  g.rotateY(-Math.PI / 2);
  g.translate(-1.2212, 0, s * POSTE_Z);
  pon("base", "madera", vetear(g, 1));
  for (const y of [0.285, 0.17]) tornillo("base", v(-1.2422, y, s * POSTE_Z), v(-1, 0, 0), 0.0085);

  /* Pomo de ocho caras, tuerca, varilla y cáncamo */
  const eje = (x: number, dy = 0) => v(x, POLEA_Y + dy, s * POSTE_Z);
  pon("base", "goma", barra(eje(-1.268), eje(-1.2425), 0.022, 8, 0.004));
  pon("base", "acero", barra(eje(-1.2735), eje(-1.267), 0.0075, 6));
  pon("base", "acero", barra(eje(-1.2), eje(-1.172), 0.0045, 10));
  pon("base", "acero", barra(eje(-1.2), eje(-1.194), 0.012, 18));
  pon("base", "acero", aro(eje(-1.164), v(0, 0, 1), 0.0085, 0.0026));
  /* Dos poleas gemelas, vencidas hacia la cuerda */
  for (const lado of [-1, 1]) {
    const g2 = perfil(redondeado(-0.008, -0.013, 0.056, 0.026, 0.0125), 0.0085, 0, 0.0025, 8);
    g2.rotateZ(-0.34);
    g2.rotateY(-s * lado * 0.1);
    g2.translate(-1.158, POLEA_Y - 0.004, s * POSTE_Z + lado * 0.0075);
    pon("base", "goma", g2);
    pon("base", "acero", barra(v(-1.128, POLEA_Y - 0.015, s * POSTE_Z + lado * 0.0115), v(-1.128, POLEA_Y - 0.015, s * POSTE_Z + lado * 0.0145), 0.0045, 12));
  }
});

/* ── Plataforma de pies: cojín sobre tablero de contrachapado ── */
pieza = PIEZA.plataforma;
pon("base", "cuero", cojin([0.268, 0.056, 0.62], [1.128, 0.425, 0]));
{
  const g = liston([0.262, 0.021, 0.612], [1.128, 0.3865, 0], 0.0022);
  pon("base", "madera", g);
  chapas(g);
}
alosDos((s) => {
  pon("base", "goma", caja([0.19, 0.026, 0.028], [1.12, 0.3635, s * 0.262], 0.004));
  pon("base", "acero", barra(v(1.05, 0.364, s * 0.277), v(1.05, 0.364, s * 0.281), 0.006, 14));
});

/* ── Pletina de los muelles: tres peldaños de acero negro con cinco carretes cada uno ── */
pieza = PIEZA.bastidor;
const PLETINA_X = 0.876; // primera fila, donde se enganchan
const MUELLE_Y = 0.338;
const MUELLES_Z = [-0.15, -0.075, 0, 0.075, 0.15];
{
  const f = new THREE.Shape();
  f.moveTo(0.85, 0.3).lineTo(0.85, 0.3175).lineTo(0.9, 0.3175).lineTo(0.9, 0.3295).lineTo(0.945, 0.3295).lineTo(0.945, 0.3415);
  f.lineTo(0.992, 0.3415).lineTo(0.992, 0.368).lineTo(1.03, 0.368).lineTo(1.03, 0.3).closePath();
  pon("base", "goma", perfil(f, 0.548, 0, 0.0011, 2), "#161616");
  [PLETINA_X, 0.9225, 0.9685].forEach((x, fila) => {
    const y = 0.3175 + fila * 0.012;
    for (const z of MUELLES_Z) {
      /* Carrete de nailon: dos discos y el cuello donde descansa la anilla */
      const g = new THREE.LatheGeometry(
        [[0, 0], [0.0128, 0], [0.0136, 0.0008], [0.0136, 0.0062], [0.0128, 0.007], [0.0088, 0.0092], [0.0084, 0.0125], [0.0084, 0.0215], [0.0088, 0.0245], [0.0104, 0.0262], [0.011, 0.027], [0.011, 0.0318], [0.0102, 0.0326], [0, 0.0326]]
          .map(([r, h]) => new THREE.Vector2(r, h)),
        22,
      );
      g.translate(x, y, z);
      g.deleteAttribute("uv");
      pon("base", "goma", pulir(g, 0.6), "#57554f");
      /* Arandela y tornillo de cabeza hexagonal con su hueco */
      const alto = y + 0.0325;
      pon("base", "acero", barra(v(x, alto, z), v(x, alto + 0.0011, z), 0.0078, 20, 0.0003));
      pon("base", "acero", barra(v(x, alto + 0.001, z), v(x, alto + 0.0062, z), 0.0052, 6, 0.0007));
      pon("base", "goma", barra(v(x, alto + 0.0061, z), v(x, alto + 0.0064, z), 0.0026, 6, 0));
    }
  });
  alosDos((s) => tornillo("base", v(0.9225, 0.3295, s * 0.246), v(0, 1, 0), 0.0066));
}

/* ── Barra de pies ── */
pieza = PIEZA.barra;
const EJE = v(0.936, 0.279, 0);
const TOPE = v(1.214, 0.697, 0);
alosDos((s) => {
  /* Media luna con la ranura dentada de las posiciones */
  const [cx, cy, r] = [EJE.x, 0.297, 0.104];
  const luna = new THREE.Shape();
  luna.moveTo(cx - r, cy).absarc(cx, cy, r, Math.PI, Math.PI * 2, false);
  luna.lineTo(cx + r, cy + 0.02).absarc(cx + r - 0.008, cy + 0.02, 0.008, 0, Math.PI / 2, false);
  luna.lineTo(cx - r + 0.008, cy + 0.028).absarc(cx - r + 0.008, cy + 0.02, 0.008, Math.PI / 2, Math.PI, false).closePath();
  const ranura = new THREE.Path();
  const [a0, a1, DIENTES] = [Math.PI * 1.06, Math.PI * 1.94, 9];
  const N = DIENTES * 8;
  for (let i = 0; i <= N; i++) {
    const a = a0 + ((a1 - a0) * i) / N;
    const diente = i % 8 > 1 && i % 8 < 6 ? 0.056 : 0.069;
    const q: [number, number] = [cx + Math.cos(a) * diente, cy - 0.006 + Math.sin(a) * diente];
    if (i) ranura.lineTo(...q);
    else ranura.moveTo(...q);
  }
  for (let i = 24; i >= 0; i--) {
    const a = a0 + ((a1 - a0) * i) / 24;
    ranura.lineTo(cx + Math.cos(a) * 0.08, cy - 0.006 + Math.sin(a) * 0.08);
  }
  ranura.closePath();
  luna.holes.push(ranura);
  pon("base", "acero", perfil(luna, 0.004, s * (FUERA + 0.0024), 0.0005, 20));
  for (const [dx, dy] of [[-0.088, 0.012], [0.088, 0.012], [0, -0.095]]) tornillo("base", v(cx + dx, cy + dy, s * (FUERA + 0.0044)), v(0, 0, s), 0.0042);

  /* Brazo: pletina de cantos redondos que abre un poco hacia arriba */
  const dir = TOPE.clone().sub(EJE);
  const brazo = redondeado(-0.022, -0.021, dir.length() + 0.044, 0.042, 0.0209);
  const g = perfil(brazo, 0.006, 0, 0.0008, 14);
  g.applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.atan2(dir.y, dir.x)).setPosition(EJE.x, EJE.y, 0));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + s * (FUERA + 0.0085 + 0.013 * ((p.getY(i) - EJE.y) / dir.y)));
  pon("base", "acero", g);
  tornillo("base", v(EJE.x, EJE.y, s * (FUERA + 0.0114)), v(0, 0, s), 0.0115);
  tornillo("base", v(TOPE.x, TOPE.y, s * (FUERA + 0.0245)), v(0, 0, s), 0.0095);
  const giro = Math.atan2(dir.y, dir.x);
  tornillo("base", v(EJE.x - Math.cos(giro) * 0.0, EJE.y + 0.05, s * (FUERA + 0.013)).add(v(0.033, 0, 0)), v(0, 0, s), 0.004);
});
{
  /* Rodillo de espuma: los extremos se cierran con un canto blando */
  const L = FUERA + 0.017;
  const curva = [[0, 0], [0.02, 0], [0.0255, 0.0015], [0.0275, 0.006], [0.0275, L * 2 - 0.006], [0.0255, L * 2 - 0.0015], [0.02, L * 2], [0, L * 2]];
  const g = new THREE.LatheGeometry(curva.map(([r, y]) => new THREE.Vector2(r, y)), 32);
  g.rotateX(Math.PI / 2);
  g.translate(TOPE.x, TOPE.y, -L);
  const { position: q, uv } = g.attributes;
  for (let i = 0; i < q.count; i++) uv.setXY(i, (q.getZ(i) + 1.5) / 6, (Math.atan2(q.getY(i) - TOPE.y, q.getX(i) - TOPE.x) * 0.0275 + 0.5) / 6);
  pon("base", "cuero", pulir(g, 0.8));
}

pieza = PIEZA.bastidor;
/* ── Correa del frontal, pomos y ruedas ── */
alosDos((s) => {
  const z = s * 0.213;
  pon("base", "goma", barra(v(1.2222, 0.256, z), v(1.232, 0.256, z), 0.011, 16));
  pon("base", "goma", barra(v(1.232, 0.256, z), v(1.25, 0.256, z), 0.0225, 10, 0.004));
  tornillo("base", v(1.25, 0.256, z), v(1, 0, 0), 0.006);
  /* Hebilla */
  const dir = v(0.01, -0.09, -s * 0.045).normalize();
  const h = caja([0.004, 0.012, 0.04], [0, 0, 0], 0.0015);
  h.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v(0, -1, 0), dir));
  h.translate(1.2445, 0.205, s * 0.19);
  pon("base", "acero", h);
  /* Rueda con horquilla */
  const w = s * 0.262;
  pon("base", "goma", caja([0.03, 0.062, 0.022], [1.2142, 0.058, w], 0.005));
  tornillo("base", v(1.2294, 0.074, w), v(1, 0, 0), 0.0055);
  for (const l of [-1, 1]) pon("base", "acero", caja([0.052, 0.014, 0.0025], [1.234, 0.04, w + l * 0.0145], 0.001));
  const rueda = new THREE.LatheGeometry(
    [[0.004, -0.007], [0.02, -0.007], [0.022, -0.0105], [0.029, -0.0105], [0.0325, -0.007], [0.0335, 0], [0.0325, 0.007], [0.029, 0.0105], [0.022, 0.0105], [0.02, 0.007], [0.004, 0.007]].map(([r, y]) => new THREE.Vector2(r, y)),
    30,
  );
  rueda.rotateX(Math.PI / 2);
  rueda.translate(1.2525, 0.036, w);
  rueda.deleteAttribute("uv");
  pon("base", "goma", pulir(rueda, 0.5));
  pon("base", "acero", barra(v(1.2525, 0.036, w - 0.018), v(1.2525, 0.036, w + 0.018), 0.005, 12));
});
{
  const cae = (t: number) => {
    const q = Math.abs(t);
    return v(1.246 + 0.052 * (1 - q ** 3), 0.092 + 0.156 * q ** 2.6, 0.213 * Math.sign(t) * q ** 0.86);
  };
  const paso = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => cae(a + ((b - a) * i) / n));
  pon("base", "goma", cinta(paso(-1, 1, 16), 0.03, 0.0035, 64, v(1, 0.15, 0)));
  /* Agarre acolchado del centro */
  const agarre = cinta(paso(-0.62, 0.62, 10), 0.036, 0.021, 40, v(1, 0.15, 0));
  pon("base", "cuero", agarre);
}

/* ── Carro ── */
pieza = PIEZA.carro;
{
  const f = redondeado(-0.193, -0.297, 0.968, 0.594, 0.028);
  const g = perfil(f, 0.021, 0, 0.002, 8);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0.3685, 0);
  pon("carro", "madera", vetear(g, 0));
  chapas(g);
}
/* Largueros y ruedas que apoyan en la guía */
alosDos((s) => {
  pon("carro", "goma", caja([0.9, 0.026, 0.03], [0.29, 0.345, s * 0.255], 0.003));
  for (const x of [-0.13, 0.29, 0.71]) pon("carro", "goma", barra(v(x, 0.312, s * 0.279), v(x, 0.312, s * 0.3), 0.0165, 20));
});
pieza = PIEZA.colchon;
pon("carro", "cuero", cojin([0.763, 0.062, 0.592], [0.3875, 0.4095, 0], { canto: 0.02 }));
/* Reposacabezas, sobre su tabla */
pieza = PIEZA.cabeza;
{
  const g = liston([0.2, 0.018, 0.15], [-0.17, 0.3885, 0], 0.002);
  pon("carro", "madera", g);
  chapas(g);
}
pon("carro", "cuero", cojin([0.275, 0.046, 0.176], [-0.1465, 0.419, 0], { esquina: 0.026, canto: 0.015 }));

pieza = PIEZA.hombreras;
alosDos((s) => {
  const z = s * 0.163;
  /* Hombrera: cojín en arco, con la espuma blanda en los cantos y su costura */
  const arco = (mete: number) => {
    const [x0, w, y0, y1] = [-0.0485, 0.0475 - mete, 0.418, 0.549];
    const f = new THREE.Shape();
    f.moveTo(x0 - w, y0).lineTo(x0 + w, y0).lineTo(x0 + w, y1).absarc(x0, y1, w, 0, Math.PI, false).closePath();
    return f;
  };
  pon("carro", "cuero", (() => {
    const g = perfil(arco(0), 0.084, z, 0.013, 18);
    const { position: p } = g.attributes;
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) uv.set([(p.getX(i) + p.getZ(i) + 1.5) / 6, (p.getY(i) + p.getZ(i) + 1) / 6], i * 2);
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    return g;
  })());
  for (const l of [-1, 1]) {
    const costura = new THREE.CatmullRomCurve3(arco(0.0055).getSpacedPoints(60).slice(0, -1).map((q) => v(q.x, q.y, z + l * 0.0355)), true);
    const g = new THREE.TubeGeometry(costura, 90, 0.0011, 5, true);
    g.deleteAttribute("uv");
    pon("carro", "goma", g, "#121111");
  }
  /* Zócalo rígido que la sujeta y placa con sus tornillos */
  pon("carro", "goma", caja([0.104, 0.05, 0.092], [-0.0485, 0.4045, z], 0.006));
  pon("carro", "goma", caja([0.098, 0.026, 0.082], [-0.142, 0.3925, z], 0.006));
  pon("carro", "goma", caja([0.006, 0.12, 0.054], [-0.0985, 0.468, z], 0.0025));
  for (const [y, l] of [[0.505, 0.017], [0.505, -0.017], [0.452, 0.017], [0.452, -0.017]]) tornillo("carro", v(-0.1016, y, z + l), v(-1, 0, 0), 0.0032);
  tornillo("carro", v(-0.15, 0.4055, z), v(0, 1, 0), 0.0095);
  /* Cuerno */
  pon("carro", "goma", barra(v(-0.122, 0.402, s * 0.198), v(-0.122, 0.492, s * 0.198), 0.0072, 14, 0.003));
  /* Mordaza de la cuerda larga */
  pon("carro", "goma", caja([0.032, 0.022, 0.056], [-0.146, 0.3895, s * 0.246], 0.005));
  for (const l of [-1, 1]) tornillo("carro", v(-0.146, 0.4005, s * 0.246 + l * 0.018), v(0, 1, 0), 0.0045);
  tornillo("carro", v(-0.066, 0.379, s * 0.252), v(0, 1, 0), 0.0065);
});

/* ── Herraje del muelle ── uno, en z = 0: campana de goma, anilla de acero y, dentro, el aro de
   plástico de color. La espiral se calcula en la tarjeta gráfica (muelle.ts) ── */
pieza = PIEZA.muelles;
{
  const eje = (perfiles: [number, number][], lados: number) => {
    const g = new THREE.LatheGeometry(perfiles.map(([r, x]) => new THREE.Vector2(r, x)), lados);
    g.rotateZ(-Math.PI / 2); // el eje del torno pasa a ser +X
    g.translate(0, MUELLE_Y, 0);
    g.deleteAttribute("uv");
    return pulir(g, 0.6);
  };
  /* Campana: abraza la espiral, se estrecha y se abre hacia la anilla */
  pon("muelle", "goma", eje([[0, 0.826], [0.0098, 0.826], [0.0114, 0.8268], [0.0118, 0.829], [0.0112, 0.8325], [0.0094, 0.8362], [0.0088, 0.8392], [0.0094, 0.8425], [0.0118, 0.8468], [0.0142, 0.8502], [0.0151, 0.8524], [0.0148, 0.8542], [0.0136, 0.855], [0.0062, 0.8552], [0, 0.8552]], 36), "#141313");
  pon("muelle", "acero", eje([[0, 0.8545], [0.0042, 0.8545], [0.0042, 0.8578], [0.0034, 0.8586], [0, 0.8586]], 16));
  const anilla = v(PLETINA_X, MUELLE_Y, 0);
  const toro = (radio: number, grueso: number, alto: number, caras: number, lados: number) => {
    const g = new THREE.TorusGeometry(radio, grueso, caras, lados);
    g.scale(1, 1, alto);
    g.rotateX(Math.PI / 2);
    g.translate(anilla.x, anilla.y, anilla.z);
    g.deleteAttribute("uv");
    return pulir(g, 1.2);
  };
  pon("muelle", "acero", toro(0.0171, 0.00205, 1.15, 12, 56));
  /* El aro asoma por arriba y por abajo del acero, con su pequeño labio */
  {
    const g = new THREE.LatheGeometry(
      [[0.0121, -0.0031], [0.0124, -0.0036], [0.0149, -0.0036], [0.0156, -0.0031], [0.0156, -0.0024], [0.0152, -0.0018], [0.0152, 0.0018], [0.0156, 0.0024], [0.0156, 0.0031], [0.0149, 0.0036], [0.0124, 0.0036], [0.0121, 0.0031], [0.0121, -0.0031]]
        .map(([r, y]) => new THREE.Vector2(r, y)),
      56,
    );
    g.translate(anilla.x, anilla.y, anilla.z);
    g.deleteAttribute("uv");
    pon("muelle", "aro", pulir(g, 0.55));
  }
}

pieza = PIEZA.cuerdas;
/* ── Cuerdas ── U = cuánto acompañan al carro; la escena les da la comba al aflojarse ── */
const conAvance = (g: THREE.BufferGeometry, u: number) => {
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2).map((_, i) => (i % 2 ? 0 : u)), 2));
  return g;
};
alosDos((s) => {
  const cae = (z0: number, fin: THREE.Vector3, comba: number) =>
    Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      const p = v(-1.112, POLEA_Y - 0.021, s * POSTE_Z + z0).lerp(fin, t);
      p.y -= Math.sin(Math.PI * t) * comba;
      return p;
    });
  const anilla = v(-0.405, 0.446, s * 0.166);
  pon("cuerdas", "goma", tubo(cae(-s * 0.0075, anilla.clone().add(v(-0.055, 0.008, s * 0.004)), 0.05), 0.0042, 40, 8, (t) => t));
  pon("cuerdas", "goma", tubo(cae(s * 0.0075, v(-0.13, 0.393, s * 0.246), 0.085), 0.0042, 48, 8, (t) => t));
  /* Casquillo, mosquetón y anilla */
  const c0 = anilla.clone().add(v(-0.068, 0.012, s * 0.005));
  pon("cuerdas", "goma", conAvance(barra(c0, anilla.clone().add(v(-0.03, 0.004, s * 0.002)), 0.0066, 12, 0.002), 1));
  pon("cuerdas", "acero", conAvance(barra(anilla.clone().add(v(-0.031, 0.004, s * 0.002)), anilla.clone().add(v(-0.014, 0.001, 0)), 0.0034, 10), 1));
  pon("cuerdas", "acero", conAvance(aro(anilla, v(0.15, 1, 0.5 * s), 0.0155, 0.0022, 30), 1));
  /* Asa: cinta doble que se abre y abraza el cuerno */
  const zc = s * 0.166;
  pon("cuerdas", "goma", conAvance(cinta([v(-0.392, 0.446, zc), v(-0.35, 0.4455, zc), v(-0.3, 0.445, zc)], 0.026, 0.008, 8, v(0, 0, 1)), 1));
  pon(
    "cuerdas",
    "goma",
    conAvance(
      cinta(
        [
          v(-0.318, 0.445, zc), v(-0.285, 0.4445, zc + 0.008), v(-0.24, 0.443, zc + 0.027), v(-0.19, 0.441, zc + 0.039), v(-0.14, 0.44, zc + 0.041),
          v(-0.112, 0.44, zc + 0.024), v(-0.108, 0.44, zc), v(-0.112, 0.44, zc - 0.024),
          v(-0.14, 0.44, zc - 0.041), v(-0.19, 0.441, zc - 0.039), v(-0.24, 0.443, zc - 0.027), v(-0.285, 0.4445, zc - 0.008),
        ],
        0.026, 0.0035, 72, v(0, 1, 0).cross(v(1, 0, 0)), true,
      ),
      1,
    ),
  );
});

/* ── Mapa de luz: cada superficie recibe su hueco en una lámina común ── */
type Malla = { tinta: Tinta; geo: THREE.BufferGeometry };

function desplegar(mallas: Malla[]): { mallas: Malla[]; ocupado: number } {
  const orden = mallas.map((m) => m.geo);
  const todo = mergeGeometries(orden)!;
  const caraDe = new Uint32Array(todo.index!.count / 3);
  let c = 0;
  orden.forEach((g, i) => { caraDe.fill(i, c, (c += g.index!.count / 3)); });

  const atlas = new watlas.Atlas();
  atlas.addMesh({
    vertexPositionData: todo.attributes.position.array as Float32Array,
    vertexCount: todo.attributes.position.count,
    vertexPositionStride: 12,
    vertexNormalData: todo.attributes.normal.array as Float32Array,
    vertexNormalStride: 12,
    indexData: new Uint32Array(todo.index!.array),
    indexCount: todo.index!.count,
    faceMaterialData: caraDe,
    epsilon: 1e-7,
  });
  atlas.generate({ maxCost: 3, normalSeamWeight: 1.2 }, { resolution: 2048, padding: 3, bilinear: true, rotateCharts: true });
  const m = atlas.getMesh(0);
  const idx = new Uint32Array(m.indexCount);
  m.getIndexArray(idx);
  const lamina = Math.max(atlas.width, atlas.height);
  const uso = new Float32Array(Math.max(1, atlas.atlasCount));
  atlas.getUtilization(uso);

  /* Se reparte otra vez por materiales, con los vértices que haya duplicado el despliegue */
  const salida = orden.map((_, k) => {
    const nuevos = new Map<number, number>();
    const indice: number[] = [];
    const deDonde: { xref: number; uv: [number, number] }[] = [];
    for (let i = 0; i < idx.length; i++) {
      if (caraDe[Math.floor(i / 3)] !== k) continue;
      let n = nuevos.get(idx[i]);
      if (n === undefined) {
        n = deDonde.length;
        nuevos.set(idx[i], n);
        const q = m.getVertex(idx[i]);
        deDonde.push({ xref: q.xref, uv: [q.uv[0], q.uv[1]] });
      }
      indice.push(n);
    }
    const g = new THREE.BufferGeometry();
    for (const [nombre, tam] of [["position", 3], ["normal", 3], ["uv", 2], ["color", 4], ["datos", 4]] as const) {
      const a = todo.attributes[nombre].array;
      const b = new Float32Array(deDonde.length * tam);
      deDonde.forEach((q, i) => { for (let j = 0; j < tam; j++) b[i * tam + j] = a[q.xref * tam + j]; });
      g.setAttribute(nombre, new THREE.BufferAttribute(b, tam));
    }
    g.setAttribute("uv1", new THREE.BufferAttribute(new Float32Array(deDonde.flatMap((q) => [q.uv[0] / lamina, q.uv[1] / lamina])), 2));
    g.setIndex(indice);
    return { tinta: mallas[k].tinta, geo: g };
  });
  return { mallas: salida, ocupado: uso[0] };
}

/* ── Exportación ── */
await watlas.Initialize();
await MeshoptEncoder.ready;

const doc = new Document();
doc.createBuffer();
const escena = doc.createScene("reformer");
const lineal = (hex: string) => new THREE.Color(hex).toArray() as [number, number, number];
const material: Record<Tinta, Material> = {
  madera: doc.createMaterial("madera").setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(0.5).setMetallicFactor(0),
  cuero: doc.createMaterial("cuero").setBaseColorFactor([...lineal("#262626"), 1]).setRoughnessFactor(0.52).setMetallicFactor(0),
  goma: doc.createMaterial("goma").setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(0.6).setMetallicFactor(0),
  aro: doc.createMaterial("aro").setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(0.4).setMetallicFactor(0),
  acero: doc.createMaterial("acero").setBaseColorFactor([...lineal("#c4c0ba"), 1]).setRoughnessFactor(0.34).setMetallicFactor(1),
};

let triangulos = 0;
for (const nodo of ["base", "carro", "muelle", "cuerdas"] as Nodo[]) {
  const juntas = (["madera", "cuero", "goma", "acero", "aro"] as Tinta[]).flatMap((tinta) => {
    const grupo = piezas.filter((p) => p.nodo === nodo && p.tinta === tinta);
    return grupo.length ? [{ tinta, geo: mergeGeometries(grupo.map((p) => p.geo))! }] : [];
  });
  const conLuz = nodo === "base" || nodo === "carro";
  const { mallas, ocupado } = conLuz ? desplegar(juntas) : { mallas: juntas, ocupado: 0 };
  const malla = doc.createMesh(nodo);
  for (const { tinta, geo } of mallas) {
    triangulos += geo.index!.count / 3;
    const acc = (nombre: string, tipo: "VEC2" | "VEC3" | "VEC4") =>
      doc.createAccessor().setType(tipo).setArray(new Float32Array(geo.attributes[nombre].array));
    const prim = doc
      .createPrimitive()
      .setMaterial(material[tinta])
      .setIndices(doc.createAccessor().setType("SCALAR").setArray(new Uint32Array(geo.index!.array)))
      .setAttribute("POSITION", acc("position", "VEC3"))
      .setAttribute("NORMAL", acc("normal", "VEC3"));
    if (tinta === "goma") prim.setAttribute("COLOR_0", acc("color", "VEC4"));
    if (tinta === "madera" || tinta === "cuero" || !conLuz) prim.setAttribute("TEXCOORD_0", acc("uv", "VEC2"));
    if (conLuz) prim.setAttribute("TEXCOORD_1", acc("uv1", "VEC2"));
    prim.setAttribute("_DATOS", doc.createAccessor().setType("VEC4").setArray(new Uint8Array(geo.attributes.datos.array)));
    malla.addPrimitive(prim);
    console.log(`  ${nodo}/${tinta}: ${geo.index!.count / 3} triángulos`);
  }
  if (conLuz) console.log(`  ${nodo}: lámina de luz ocupada al ${(ocupado * 100).toFixed(0)} %`);
  escena.addChild(doc.createNode(nodo).setMesh(malla));
}

/* Copia sin comprimir para Blender (luz.py) */
if (process.env.PLANO) await writeFile(process.env.PLANO, await new NodeIO().writeBinary(doc));

const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: "medium", quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8, quantizeTexcoord: 14 }));
const glb = await io.writeBinary(doc);
await mkdir("public/modelos", { recursive: true });
await writeFile(SALIDA, glb);
console.log(`${SALIDA}: ${triangulos} triángulos · ${(glb.byteLength / 1024).toFixed(0)} KB`);
