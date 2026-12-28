/* La espiral de los muelles. No viene en el modelo: es alambre redondo de 3 mm enrollado, y cada
   punto se calcula en la tarjeta gráfica a partir de su vuelta. Así se abre de verdad al estirarse,
   sus normales son exactas y no se descarga ni un byte.
   De lejos el alambre mide menos que un punto de pantalla: ahí basta un cilindro que lo imita. */

import { BufferAttribute, BufferGeometry, Color, MeshStandardMaterial } from "three";
import { ajustarNiveles } from "./entorno";
import { CORTE_PIXEL, CORTE_VERTICE, EN_SU_SITIO, GLSL_REFLEJO } from "./materiales";

/** Medidas de las máquinas del estudio, en metros */
const RADIO = 0.0119; // del centro de la espiral al del alambre
const ALAMBRE = 0.0015;
const VUELTAS = 330; // todas; cerrado mide 99 cm, casi todo bajo el carro
const FIN = 0.8275; // donde entra en la campana de goma
const ALTURA = 0.338;

/** Colores de los aros, de un lado al otro de la máquina: rojo, verde, amarillo, verde, rojo */
export const AROS = ["#b3141d", "#0f7a45", "#e9b90c", "#0f7a45", "#b3141d"];

export function geometriaMuelle(cerca: boolean, fino: boolean) {
  const VISTAS = fino ? 168 : 132; // las que pueden asomar del carro
  const porVuelta = cerca ? (fino ? 15 : 11) : 0;
  const largo = cerca ? VISTAS * porVuelta : 24;
  const caras = cerca ? (fino ? 8 : 6) : 14;
  const g = new BufferGeometry();
  const sitio = new Float32Array((largo + 1) * (caras + 1) * 2);
  const indice = new Uint16Array(largo * caras * 6);
  for (let i = 0, n = 0; i <= largo; i++) for (let j = 0; j <= caras; j++, n += 2) sitio.set([(i / largo) * VISTAS, (j / caras) * Math.PI * 2], n);
  for (let i = 0, n = 0; i < largo; i++) {
    for (let j = 0; j < caras; j++, n += 6) {
      const a = i * (caras + 1) + j;
      const b = a + caras + 1;
      indice.set([a, a + 1, b, b, a + 1, b + 1], n);
    }
  }
  g.setAttribute("sitio", new BufferAttribute(sitio, 2));
  /* Three.js pide una posición; la de verdad la pone el sombreador */
  g.setAttribute("position", new BufferAttribute(new Float32Array((largo + 1) * (caras + 1) * 3), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array((largo + 1) * (caras + 1) * 3).fill(0.577), 3));
  g.setIndex(new BufferAttribute(indice, 1));
  return g;
}

export function materialMuelle(cerca: boolean) {
  const m = new MeshStandardMaterial({ name: `espiral-${cerca}`, color: new Color("#c2c6ca"), metalness: 1, roughness: cerca ? 0.17 : 0.24 });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        attribute vec2 sitio;
        attribute float avance;
        attribute float lado;
        varying float vCorte;
        varying vec3 vSitio;
        varying vec4 vEspiral; // cara del alambre (hacia fuera, de lado), hueco entre vueltas, luz
        varying vec3 vEje;
        varying float vVuelta;`)
      .replace("#include <beginnormal_vertex>", /* glsl */ `
        float paso = ${2 * ALAMBRE} * (1.04 + avance / ${(VUELTAS * 2 * ALAMBRE).toFixed(4)});
        float fin = ${FIN};
        ${cerca
          ? /* glsl */ `
        float a = 6.2831853 * sitio.x;
        vec3 fuera = vec3(0.0, cos(a), sin(a));
        vec3 rumbo = normalize(vec3(-paso / 6.2831853, ${RADIO} * vec2(-sin(a), cos(a))));
        vec3 costado = cross(rumbo, fuera);
        vec3 objectNormal = fuera * cos(sitio.y) + costado * sin(sitio.y);
        vec3 punto = vec3(fin - sitio.x * paso, ${ALTURA}, 0.0) + fuera * ${RADIO} + objectNormal * ${ALAMBRE};
        vEspiral = vec4(cos(sitio.y), sin(sitio.y), ${2 * ALAMBRE} / paso, 1.0);`
          : /* glsl */ `
        vec3 objectNormal = vec3(0.0, cos(sitio.y), sin(sitio.y));
        vec3 punto = vec3(fin - sitio.x * paso, ${ALTURA}, 0.0) + objectNormal * ${RADIO + ALAMBRE};
        vEspiral = vec4(1.0, 0.0, ${2 * ALAMBRE} / paso, 1.0);`}
        vVuelta = sitio.x - sitio.y / 6.2831853;
        /* Bajo el carro y bajo la plataforma casi no entra luz */
        vEspiral.w = smoothstep(-0.05, 0.075, punto.x - (0.769 - avance));
        vEje = normalize(normalMatrix * mat3(instanceMatrix) * vec3(1.0, 0.0, 0.0));`)
      .replace("#include <begin_vertex>", `vec3 transformed = punto;\n        vSitio = ${EN_SU_SITIO};\n        ${CORTE_VERTICE}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n        ${CORTE_PIXEL}`)
      .replace("#include <common>", `#include <common>
        varying float vCorte;
        varying vec3 vSitio;
        varying vec4 vEspiral;
        varying vec3 vEje;
        varying float vVuelta;`)
      .replace("#include <lights_physical_pars_fragment>", `#include <lights_physical_pars_fragment>\n${GLSL_REFLEJO}`)
      .replace("#include <normal_fragment_maps>", cerca
        ? "vec2 cara = vEspiral.xy;"
        : /* glsl */ `
        /* El cilindro imita el alambre: cada vuelta gira la normal hacia los lados. Cuando ya no
           cabe en un punto de pantalla, se funde en un brillo más ancho */
        float nitido = 1.0 - smoothstep(0.25, 0.75, fwidth(vVuelta));
        float w = (fract(vVuelta) - 0.5) * 2.0 / vEspiral.z;
        float lado = clamp(w, -0.97, 0.97) * nitido;
        vec2 cara = vec2(sqrt(1.0 - lado * lado), lado);
        normal = normalize(normal * cara.x - vEje * cara.y);
        float hueco = smoothstep(0.97, 1.04, abs(w)) * nitido;
        roughnessFactor = mix(0.42, roughnessFactor, nitido);
        diffuseColor.rgb *= mix(1.0 - 0.45 * (1.0 - nitido), 0.12, hueco);`)
      .replace("#include <lights_fragment_maps>", /* glsl */ `
        /* Entre vuelta y vuelta el alambre se tapa a sí mismo: ni luz ni reflejo, solo acero oscuro */
        float junto = vEspiral.z;
        float tapa = smoothstep(-0.25, 0.75, cara.x + (1.0 - junto) * 0.55);
        tapa *= 1.0 - 0.75 * junto * smoothstep(0.55, 1.0, abs(cara.y));
        float llega = mix(0.05, 1.0, vEspiral.w);
        vec3 r = reflejoCerca(geometryViewDir, geometryNormal, material.roughness);
        /* El reflejo que sale hacia la vuelta vecina se encuentra con ella */
        float vecina = junto * smoothstep(0.25, 0.8, abs(dot(reflect(-geometryViewDir, geometryNormal), vEje)));
        r *= mix(vec3(1.0), vec3(0.23, 0.215, 0.2), vecina);
        irradiance += getIBLIrradiance(geometryNormal) * tapa * llega;
        radiance += r * tapa * llega;
        /* El foco del plató, en cada vuelta */
        vec3 sol = normalize((viewMatrix * vec4(0.55, 0.8, -0.24, 0.0)).xyz);
        float destello = pow(max(dot(reflect(-geometryViewDir, geometryNormal), sol), 0.0), 26.0);
        radiance += vec3(2.6, 2.45, 2.2) * destello * tapa * llega * (1.0 - 0.7 * vecina);`);
  };
  ajustarNiveles(m);
  m.customProgramCacheKey = () => m.name;
  return m;
}
