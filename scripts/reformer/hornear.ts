/* Prepara y guarda en public/modelos los reflejos y las texturas que la escena lee ya hechos.
   Con el servidor en marcha (npx vite --port 3005):
     npx tsx scripts/reformer/hornear.ts [entorno] [texturas]      (sin nada: los dos)
   Orden completo si cambia el modelo: modelo.ts → luz.py (Blender) → hornear.ts → imagenes.ts */

import { writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { abrirChrome } from "./chrome";

const pedido = process.argv.slice(2);
const toca = (que: string) => !pedido.length || pedido.includes(que);
const guarda = async (archivo: string, datos: Buffer) => {
  await writeFile(`public/modelos/${archivo}`, datos);
  console.log(`public/modelos/${archivo}`, `${(datos.byteLength / 1024).toFixed(0)} KB`);
};

const { js, abre, cierra } = await abrirChrome();
try {
  await abre("/scripts/reformer/horno.html", "listo");
  if (toca("entorno")) await guarda("entorno.bin", gzipSync(Buffer.from(String(await js("entorno()")), "base64"), { level: 9 }));
  if (toca("texturas")) {
    for (const [nombre, url] of Object.entries(await js<Record<string, string>>("texturas()"))) {
      await guarda(`${nombre}.webp`, Buffer.from(url.split(",")[1], "base64"));
    }
  }
} finally {
  cierra();
}
