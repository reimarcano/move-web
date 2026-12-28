/* Imágenes fijas del apartado, sacadas de la propia escena y sin fondo: son lo que se ve sin 3D.
   Con el servidor en marcha (npx vite --port 3005):  npx tsx scripts/reformer/imagenes.ts
   Hay que repetirlo si cambian el modelo, la luz o los encuadres. */
import { writeFile } from "node:fs/promises";
import { momentos } from "../../src/components/reformer3d/guion";
import { abrirChrome } from "./chrome";

const FORMATOS = { apaisado: [800, 450, 2, ""], vertical: [390, 844, 2, "-vertical"] } as const;

const { cdp, js, abre, cierra } = await abrirChrome(9333);
try {
  for (const formato of ["apaisado", "vertical"] as const) {
    const [width, height, deviceScaleFactor, sufijo] = FORMATOS[formato];
    const m = momentos(formato);
    await cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile: false });
    await cdp("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
    await abre("/scripts/reformer/plato.html", "listo");
    await js("document.documentElement.style.background = document.body.style.background = 'none'");
    for (const [nombre, s] of Object.entries({ titulo: 0, sola: m.uno + 0.05, cuatro: m.dos + 0.05 })) {
      await js(`momento(${s}, "${formato}")`);
      const { data } = await cdp("Page.captureScreenshot", { format: "webp", quality: 82 });
      const archivo = `public/assets/move-reformer-${nombre}${sufijo}.webp`;
      const imagen = Buffer.from(data, "base64");
      await writeFile(archivo, imagen);
      console.log(archivo, `${(imagen.byteLength / 1024).toFixed(0)} KB`);
    }
  }
} finally {
  cierra();
}
