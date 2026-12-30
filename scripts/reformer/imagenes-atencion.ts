/* Las dos imágenes fijas de la nueva home (cuatro Reformers): es lo que se ve sin 3D.
   Con el servidor en marcha:  ORIGEN=http://localhost:3061 npx tsx scripts/reformer/imagenes-atencion.ts */
import { writeFile } from "node:fs/promises";
import { abrirChrome } from "./chrome";

const { cdp, js, abre, cierra } = await abrirChrome(9335);
try {
  await cdp("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  for (const [formato, width, height, s, sufijo] of [["apaisado", 800, 450, 0.5, ""], ["vertical", 390, 844, 0.35, "-vertical"]] as const) {
    await cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: false });
    await abre("/scripts/reformer/plato.html", "listo");
    await js("document.documentElement.style.background = document.body.style.background = 'none'");
    await js(`atencion(${s}, "${formato}")`);
    const { data } = await cdp("Page.captureScreenshot", { format: "webp", quality: 82 });
    const imagen = Buffer.from(data, "base64");
    await writeFile(`public/assets/move-atencion-cuatro${sufijo}.webp`, imagen);
    console.log(formato, `${(imagen.byteLength / 1024).toFixed(0)} KB`);
  }
} finally {
  cierra();
}
