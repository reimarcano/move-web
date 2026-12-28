/* Materiales del Reformer. La luz difusa (con sus sombras y rebotes) viene calculada en el
   mapa de luz; en directo solo se calculan los reflejos, que son los que cambian al mover la
   cámara. Así una imagen con calidad de foto cuesta lo que una textura.
   Los archivos los generan scripts/reformer/luz.py (Blender) y hornear.ts. */

import {
  Color,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
  type Material,
} from "three";
import { ajustarNiveles } from "./entorno";

/** Irradiancia / π que corresponde al blanco del mapa de luz. */
export const ESCALA_LUZ = 4.2;
/** El plató, en metros alrededor de cada máquina: igual que en luz.py */
const f = (n: number) => n.toFixed(4);
export const PLATO = { x: 4.5, z: 4.5, alto: 3.4, centro: 0.75, sombra: [5.2, 3] };

/** Dónde queda cada punto respecto al pie de su máquina, con la máquina ya girada y en el aire. */
export const EN_SU_SITIO = "mat3(instanceMatrix) * transformed + vec3(0.0, instanceMatrix[3].y, 0.0)";

/* Las otras tres salen del costado de la primera: lo que aún está dentro de ella no se dibuja.
   `lado` es cuánto se han apartado, con su signo; en la primera vale cero. */
const COSTADO = "0.37";
export const CORTE_VERTICE = `vCorte = lado == 0.0 ? 1.0 : (instanceMatrix * vec4(transformed, 1.0)).z * sign(lado) - ${COSTADO};`;
export const CORTE_PIXEL = "if (vCorte < 0.0) discard;";

export type Imagenes = Record<"madera" | "cuero" | "luzBase" | "luzCarro" | "luzSombra", ImageBitmap>;

/* El plató está cerca, no en el infinito: el rayo se corta con sus paredes y el reflejo cambia de
   un extremo a otro de la máquina, que es lo que hace que una superficie lisa parezca real.
   Se calcula en el sitio de cada máquina, ya girada: al bajar, la luz le resbala por encima. */
export const GLSL_REFLEJO = /* glsl */ `
  vec3 reflejoCerca(vec3 haciaCamara, vec3 normal, float rugosidad) {
    vec3 r = normalize(mix(reflect(-haciaCamara, normal), normal, pow4(rugosidad)));
    r = transformDirectionByInverseViewMatrix(r, viewMatrix);
    vec3 s = sign(r) + vec3(equal(r, vec3(0.0)));
    vec3 pared = (mix(vec3(-${f(PLATO.x)}, 0.0, -${f(PLATO.z)}), vec3(${f(PLATO.x)}, ${f(PLATO.alto)}, ${f(PLATO.z)}), step(0.0, s)) - vSitio) / (r + s * 1e-4);
    float t = max(0.05, min(min(pared.x, pared.y), pared.z));
    vec3 d = vSitio + r * t - vec3(0.0, ${f(PLATO.centro)}, 0.0); // desde donde se fotografió el plató
    return textureLod(envMap, envMapRotation * d, roughnessToMip(rugosidad)).rgb * envMapIntensity;
  }`;

function textura(imagen: ImageBitmap, color: boolean, nitidez: number) {
  const t = new Texture(imagen);
  t.flipY = false; // las imágenes ya llegan giradas si hace falta
  t.colorSpace = color ? SRGBColorSpace : NoColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.anisotropy = nitidez;
  t.needsUpdate = true;
  return t;
}

export function crearTexturas(imagenes: Imagenes, nitidez: number) {
  const madera = textura(imagenes.madera, true, nitidez);
  const cuero = textura(imagenes.cuero, false, Math.min(nitidez, 4));
  /* Las coordenadas del modelo van en metros / 6 */
  madera.wrapS = madera.wrapT = cuero.wrapS = cuero.wrapT = RepeatWrapping;
  madera.repeat.set(6 / 0.84, 6 / 0.42);
  cuero.repeat.set(6 / 0.075, 6 / 0.075);
  const luz = { base: textura(imagenes.luzBase, true, 2), carro: textura(imagenes.luzCarro, true, 2) };
  luz.base.channel = luz.carro.channel = 1;
  const sombra = textura(imagenes.luzSombra, false, 4);
  return { madera, cuero, luz, sombra };
}

export type Texturas = ReturnType<typeof crearTexturas>;

/** Pone el material definitivo a una pieza del modelo. */
export function vestir(original: Material, nodo: string, tx: Texturas) {
  const de = original as MeshStandardMaterial;
  const m = new MeshStandardMaterial({ name: `${de.name}-${nodo}`, color: de.color, vertexColors: de.vertexColors });
  const conLuz = nodo === "base" || nodo === "carro";
  if (conLuz) {
    m.lightMap = tx.luz[nodo];
    m.lightMapIntensity = Math.PI * ESCALA_LUZ;
  }
  m.dithering = true;
  let extra = "";
  if (de.name === "madera") {
    m.map = tx.madera;
    m.roughness = 0.4;
    /* La veta oscura es algo más mate que el barniz. Los cantos de contrachapado enseñan sus
       chapas: unas cortadas al hilo, claras, y otras a contrahilo, tostadas y mates */
    extra = `
        roughnessFactor += 0.22 * (0.5 - sampledDiffuseColor.r);
        float canto = vPieza.y * smoothstep(0.75, 0.45, abs(vNormalModelo.y));
        if (canto > 0.0) {
          float capa = vLocal.y / 0.00262 + 0.06 * sin(vLocal.x * 37.0) + 0.05 * sin(vLocal.z * 53.0);
          float fina = 1.0 - smoothstep(0.35, 0.9, fwidth(capa));
          float cruzada = smoothstep(0.42, 0.5, abs(fract(capa * 0.5) - 0.5) * 2.0);
          float cola = smoothstep(0.34, 0.5, abs(fract(capa) - 0.5));
          float poro = fract(sin(floor((vLocal.x + vLocal.z) * 1700.0) * 12.9898 + floor(capa) * 78.233) * 43758.5453);
          vec3 chapa = mix(vec3(0.66, 0.46, 0.285), vec3(0.33, 0.185, 0.095) * (0.75 + 0.5 * poro), cruzada);
          chapa = mix(chapa, vec3(0.2, 0.11, 0.055), cola * 0.45);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.5, 0.325, 0.19), chapa, fina), canto);
          roughnessFactor = mix(roughnessFactor, 0.5 + 0.2 * cruzada, canto);
        }`;
  } else if (de.name === "cuero") {
    m.color = new Color("#141211");
    m.normalMap = tx.cuero;
    m.normalScale.set(0.5, 0.5);
    m.roughness = 0.33;
    /* Dos lecturas de la misma piel, a distinto tamaño y girada: así no se ve que se repite.
       De lejos el grano ya no se distingue, pero sigue rompiendo el brillo: la piel se vuelve
       más mate en vez de parecer plástico. */
    extra = `
        vec3 piel = texture2D(normalMap, vNormalMapUv).rgb;
        vec3 pliegue = texture2D(normalMap, mat2(0.29, 0.2, -0.2, 0.29) * vNormalMapUv + 0.37).rgb;
        float fondo = smoothstep(0.12, 0.62, max(piel.b, 0.3));
        float lejania = smoothstep(0.004, 0.035, max(fwidth(vNormalMapUv.x), fwidth(vNormalMapUv.y)));
        fondo = mix(fondo, 0.8, lejania);
        roughnessFactor += 0.14 * (1.0 - fondo) + 0.05 * lejania - 0.05 * (pliegue.b - 0.5);
        diffuseColor.rgb *= mix(0.6, 1.08, fondo);`;
  } else if (de.name === "acero") {
    m.metalness = 1;
    m.roughness = nodo === "muelle" ? 0.19 : 0.27;
    m.color = de.color.clone().multiply(new Color(0.9, 0.955, 1.02)); // el plató es cálido; el acero, no
    /* Cepillado: rayas finísimas a lo largo de cada pletina; se funden al alejarse */
    if (nodo === "base") {
      extra = `
        float corte = vLocal.x > 0.8 && vLocal.y > 0.33 ? dot(vLocal.xy, vec2(-0.833, 0.554)) : vLocal.y;
        float raya = corte * 900.0;
        float rayado = fract(sin(floor(raya) * 78.233) * 43758.5) * 0.6 + fract(sin(floor(raya * 0.23) * 12.99) * 43758.5) * 0.4 - 0.5;
        rayado *= 1.0 - smoothstep(0.35, 1.6, fwidth(raya));
        roughnessFactor += rayado * 0.24;
        diffuseColor.rgb *= 1.0 + rayado * 0.26;`;
    }
  } else if (de.name === "aro") {
    /* Plástico teñido en masa y pulido: el color lo pone cada muelle */
    m.color = new Color("#ffffff");
    m.roughness = 0.24;
  } else {
    m.roughness = 0.46;
    /* Trenzado de la cuerda */
    if (nodo === "cuerdas") {
      extra = `
        float hebra = vTrenza.x * 62.0;
        float trenza = sin(6.2832 * (hebra + vTrenza.y * 2.0)) * sin(6.2832 * (hebra - vTrenza.y * 2.0));
        diffuseColor.rgb *= 1.0 + (vTrenza.y > 0.01 ? trenza * 0.85 * (1.0 - smoothstep(0.2, 0.7, fwidth(hebra))) : 0.0);`;
    }
  }

  m.onBeforeCompile = (shader) => {
    if (extra) shader.fragmentShader = shader.fragmentShader.replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${extra}`);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <lights_fragment_maps>",
        conLuz
          ? /* glsl */ `
        vec3 luzBase = texture2D(lightMap, vLightMapUv).rgb * lightMapIntensity;
        irradiance += luzBase;
        ${de.name === "cuero" ? "irradiance *= clamp(getIBLIrradiance(geometryNormal) / max(getIBLIrradiance(nonPerturbedNormal), vec3(0.01)), 0.6, 1.5);" : ""}
        /* Donde no llega la luz tampoco hay reflejo */
        float abierto = clamp(dot(luzBase, vec3(0.333)) * 0.42, 0.03, 1.0);
        radiance += reflejoCerca(geometryViewDir, geometryNormal, material.roughness) * abierto${de.name === "cuero" ? " * mix(0.55, 1.0, fondo)" : ""};`
          : /* glsl */ `
        irradiance += getIBLIrradiance(geometryNormal) * 0.8;
        radiance += reflejoCerca(geometryViewDir, geometryNormal, material.roughness) * 0.9;`,
      )
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n        ${CORTE_PIXEL}`)
      .replace("#include <common>", `#include <common>
        varying float vCorte;
        varying vec3 vLocal;
        varying vec3 vSitio;
        varying vec3 vNormalModelo;
        varying vec2 vPieza;
        varying vec2 vTrenza;`)
      .replace("#include <lights_physical_pars_fragment>", `#include <lights_physical_pars_fragment>\n${GLSL_REFLEJO}`);
    if (de.name === "cuero") {
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <normal_fragment_maps>", `
          vec2 relieve = ((piel.xy * 2.0 - 1.0) + (pliegue.xy * 2.0 - 1.0) * 0.75) * normalScale;
          normal = normalize(tbn * vec3(relieve, sqrt(max(0.05, 1.0 - dot(relieve, relieve)))));`);
    }
    /* Las cuerdas acompañan al carro: el extremo libre viaja con él y la cuerda se comba */
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        attribute vec4 _datos;
        attribute float avance;
        attribute float lado;
        varying float vCorte;
        varying vec3 vLocal;
        varying vec3 vSitio;
        varying vec3 vNormalModelo;
        varying vec2 vPieza;
        varying vec2 vTrenza;`)
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n        vNormalModelo = normal;")
      .replace("#include <begin_vertex>", /* glsl */ `#include <begin_vertex>
        vTrenza = uv;
        vPieza = _datos.xy;
        ${nodo === "cuerdas" ? "transformed.x -= avance * uv.x;\n        transformed.y -= avance * 0.42 * sin(3.14159 * uv.x);" : ""}
        vLocal = transformed${nodo === "carro" ? " - vec3(avance, 0.0, 0.0)" : ""};
        vSitio = ${EN_SU_SITIO.replace("transformed", "vLocal")};
        ${CORTE_VERTICE}`);
  };
  ajustarNiveles(m);
  return m;
}
