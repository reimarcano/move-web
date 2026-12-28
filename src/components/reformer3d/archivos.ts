/* Todo lo que necesita la escena, pedido a la vez que el código 3D y no después. */

import type { Imagenes } from "./materiales";

export type Archivos = { modelo: ArrayBuffer; reflejos: ArrayBuffer; imagenes: Imagenes };

const pide = async (ruta: string, signal?: AbortSignal) => {
  const respuesta = await fetch(`/modelos/${ruta}`, { signal });
  if (!respuesta.ok) throw new Error(`No se ha podido descargar ${ruta}`);
  return respuesta;
};

/* Se descodifican fuera del hilo principal. Los mapas de luz van tal cual; las texturas, giradas. */
const imagen = async (nombre: string, girada: boolean, signal?: AbortSignal) =>
  createImageBitmap(await (await pide(`${nombre}.webp`, signal)).blob(), {
    imageOrientation: girada ? "flipY" : "from-image",
    premultiplyAlpha: "none",
    colorSpaceConversion: "none",
  });

export async function pedirArchivos(ligero: boolean, signal?: AbortSignal): Promise<Archivos> {
  const talla = ligero ? "-768" : "";
  const [modelo, reflejos, madera, cuero, luzBase, luzCarro, luzSombra] = await Promise.all([
    pide("reformer.glb", signal).then((r) => r.arrayBuffer()),
    pide("entorno.bin", signal).then((r) => r.arrayBuffer()),
    imagen("madera", true, signal),
    imagen("cuero", true, signal),
    imagen(`luz-base${talla}`, false, signal),
    imagen(`luz-carro${talla}`, false, signal),
    imagen("luz-sombra", false, signal),
  ]);
  return { modelo, reflejos, imagenes: { madera, cuero, luzBase, luzCarro, luzSombra } };
}
