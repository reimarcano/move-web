/* Fotos de prueba de la escena:  npx tsx scripts/reformer/foto.ts salida.png ancho alto '{"giro":-52}' [más poses…]
   En lugar de una pose vale un instante del recorrido, en pantallas de scroll: 1.3 */
import { writeFile } from "node:fs/promises";
import { abrirChrome } from "./chrome";

const [salida, ancho, alto, ...poses] = process.argv.slice(2);
const { cdp, js, abre, cierra } = await abrirChrome(9334);
try {
  await cdp("Emulation.setDeviceMetricsOverride", { width: +ancho, height: +alto, deviceScaleFactor: 2, mobile: false });
  await abre("/scripts/reformer/plato.html", "listo");
  for (const [i, pose] of poses.entries()) {
    console.log(JSON.stringify(await js(pose.startsWith("{") ? `pon(${pose})` : `momento(${pose}, "${+ancho < +alto ? "vertical" : "apaisado"}")`)));
    const { data } = await cdp("Page.captureScreenshot", { format: "png" });
    await writeFile(salida.replace(".png", poses.length > 1 ? `-${i}.png` : ".png"), Buffer.from(data, "base64"));
  }
} finally {
  cierra();
}
