/* Reflejos de la escena, ya calculados.
   Hacerlo en el momento bloquea un teléfono medio cerca de un segundo y el resultado es
   siempre el mismo. Blender fotografía el plató en redondo (luz.py) y scripts/reformer/entorno.ts la
   prepara para cada rugosidad y la guarda en /modelos/entorno.bin. */

import { CompressedCubeTexture, HalfFloatType, RGBAFormat, ShaderChunk, type MeshStandardMaterial } from "three";

/* Three.js calcula seis niveles, de 256 a 8 píxeles por cara: a más rugosidad, más pequeño.
   El acero de los muelles (rugosidad 0,17) empieza a leer en el segundo; el primero sobra. */
export const LADOS = [128, 64, 32, 16, 8];
export const NIVELES_QUITADOS = 1;
export const RECORTE = 4; // bits de precisión que no se ven y ocupan
export const PIXELES = LADOS.reduce((suma, lado) => suma + 6 * lado * lado, 0);

export async function abrirEntorno(archivo: ArrayBuffer) {
  const abierto = new Blob([archivo]).stream().pipeThrough(new DecompressionStream("gzip"));
  const bytes = new Uint8Array(await new Response(abierto).arrayBuffer());
  if (bytes.length !== PIXELES * 6) throw new Error("Los reflejos no están completos");

  /* Tres planos (rojo, verde, azul); cada valor es la diferencia con el anterior */
  const datos = new Uint16Array(PIXELES * 4).fill(0x3c00); // 1.0 en coma flotante de 16 bits
  for (let c = 0; c < 3; c++) {
    let valor = 0;
    for (let i = 0; i < PIXELES; i++) {
      const j = c * PIXELES + i;
      valor = (valor + (bytes[j] | (bytes[PIXELES * 3 + j] << 8))) & 0xffff;
      datos[i * 4 + c] = valor << RECORTE;
    }
  }

  let desde = 0;
  const caras = Array.from({ length: 6 }, () => ({ width: LADOS[0], height: LADOS[0], mipmaps: [] as object[] }));
  for (const lado of LADOS) {
    for (const cara of caras) {
      const hasta = desde + lado * lado * 4;
      cara.mipmaps.push({ data: datos.subarray(desde, hasta), width: lado, height: lado });
      desde = hasta;
    }
  }
  const textura = new CompressedCubeTexture(caras as never, RGBAFormat as never, HalfFloatType);
  Object.assign(textura, { isPMREMTexture: true });
  textura.needsUpdate = true;
  return textura;
}

/** Los materiales buscan el nivel contando los que se han quitado. */
export function ajustarNiveles(material: MeshStandardMaterial) {
  const original = "return ENVMAP_MAX_LOD * r * ( 2.0 - r );";
  const parte = ShaderChunk.envmap_common_pars_fragment;
  if (!parte.includes(original)) throw new Error("Three.js ha cambiado: revisar ajustarNiveles");
  const total = LADOS.length - 1 + NIVELES_QUITADOS;
  const nuevo = parte.replace(original, `return max(0.0, ${total}.0 * r * (2.0 - r) - ${NIVELES_QUITADOS}.0);`);
  const previo = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    previo.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace("#include <envmap_common_pars_fragment>", nuevo);
  };
  material.customProgramCacheKey = () => material.name;
}
