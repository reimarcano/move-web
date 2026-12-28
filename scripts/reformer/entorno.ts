/* Prepara los reflejos de la escena: el plató, fotografiado en redondo por Blender
   (luz.py), filtrado para cada rugosidad.
   Se ejecuta en el navegador (horno.html); hornear.ts guarda el resultado comprimido.
   El formato lo lee src/components/reformer3d/entorno.ts. */

import { DataUtils, EquirectangularReflectionMapping, PMREMGenerator, WebGLRenderer } from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { LADOS, NIVELES_QUITADOS, PIXELES, RECORTE } from "../../src/components/reformer3d/entorno";

export async function hornearEntorno() {
  const renderer = new WebGLRenderer();
  const plato = await new HDRLoader().loadAsync("/maquetas-reformer-3d/horno/plato.hdr");
  plato.mapping = EquirectangularReflectionMapping;
  const { texture } = new PMREMGenerator(renderer).fromEquirectangular(plato);
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const dentro = (renderer.properties.get(texture) as { __webglTexture: WebGLTexture }).__webglTexture;
  gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());

  const valores = new Uint16Array(PIXELES * 3);
  let i = 0;
  LADOS.forEach((lado, nivel) => {
    const leido = new Float32Array(lado * lado * 4);
    /* Three.js guarda en espejo lo que calcula y del derecho lo que se le da hecho */
    for (const cara of [1, 0, 2, 3, 4, 5]) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + cara, dentro, nivel + NIVELES_QUITADOS);
      gl.readPixels(0, 0, lado, lado, gl.RGBA, gl.FLOAT, leido);
      if (gl.getError()) throw new Error("No se ha podido leer la textura");
      for (let y = 0; y < lado; y++) {
        for (let x = 0; x < lado; x++, i++) {
          const p = (y * lado + (lado - 1 - x)) * 4;
          for (let c = 0; c < 3; c++) valores[c * PIXELES + i] = DataUtils.toHalfFloat(leido[p + c]) >> RECORTE;
        }
      }
    }
  });

  const bytes = new Uint8Array(PIXELES * 6);
  valores.forEach((valor, j) => {
    const salto = (valor - (j % PIXELES ? valores[j - 1] : 0)) & 0xffff;
    bytes[j] = salto & 0xff;
    bytes[PIXELES * 3 + j] = salto >> 8;
  });
  return bytes;
}
