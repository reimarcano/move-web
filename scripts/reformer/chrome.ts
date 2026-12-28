/* Abre un Chrome sin ventana con la tarjeta gráfica activa y lo maneja por su protocolo. */

import { spawn } from "node:child_process";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
export const ORIGEN = process.env.ORIGEN ?? "http://localhost:3005";
export const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function abrirChrome(puerto = 9333) {
  const perfil = await mkdtemp(path.join(tmpdir(), "reformer-"));
  const proceso = spawn(CHROME, [
    "--headless=new", `--remote-debugging-port=${puerto}`, `--user-data-dir=${perfil}`, "--no-first-run",
    "--hide-scrollbars", "--use-angle=d3d11", "--force_high_performance_gpu", "about:blank",
  ]);
  let destino: { webSocketDebuggerUrl: string } | undefined;
  for (let i = 0; i < 60 && !destino; i++) {
    await espera(250);
    destino = await fetch(`http://127.0.0.1:${puerto}/json`)
      .then((r) => r.json() as Promise<{ type: string; webSocketDebuggerUrl: string }[]>)
      .then((l) => l.find((t) => t.type === "page"))
      .catch(() => undefined);
  }
  const ws = new WebSocket(destino!.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pendientes = new Map<number, (v: any) => void>();
  ws.onmessage = (m) => {
    const d = JSON.parse(String(m.data));
    if (d.id) pendientes.get(d.id)?.(d.result ?? d.error);
    else if (d.method === "Runtime.consoleAPICalled") console.log("  ·", ...d.params.args.map((a: any) => a.value ?? a.description));
    else if (d.method === "Runtime.exceptionThrown") console.log("  !", d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text);
  };
  const cdp = (method: string, params = {}) =>
    new Promise<any>((r) => {
      pendientes.set(++id, r);
      ws.send(JSON.stringify({ id, method, params }));
    });
  await cdp("Runtime.enable");
  await cdp("Page.enable");
  const js = async <T = any>(expression: string): Promise<T> => {
    const r = await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r?.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result?.value;
  };
  /** Abre una página y espera a que su título empiece por `aviso`. */
  const abre = async (url: string, aviso: string) => {
    await js("document.title = ''");
    await cdp("Page.navigate", { url: ORIGEN + url });
    for (let i = 0; i < 120; i++) {
      await espera(250);
      if ((await js<string>("document.title").catch(() => ""))?.startsWith(aviso)) return;
    }
    throw new Error(`${url} no ha terminado`);
  };
  return { cdp, js, abre, cierra: () => { ws.close(); proceso.kill(); } };
}
