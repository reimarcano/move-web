/* ────────────────────────────────────────────
   La escena: el Reformer sobre la página, sin fondo. Aquí solo vive Three.js; lo que ocurre en
   cada momento lo dicta `pose`.

   - Un solo modelo: las cuatro máquinas son instancias de la misma geometría y materiales.
   - La luz, las sombras y los rebotes vienen calculados con Blender en un plató del color de la
     página; en directo solo se calculan los reflejos y la espiral de los muelles.
   - Se dibuja solo cuando algo cambia, y nunca fuera de pantalla ni con la pestaña oculta.
   ──────────────────────────────────────────── */

import {
  BufferAttribute,
  Color,
  CustomToneMapping,
  Euler,
  InstancedBufferAttribute,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  ShaderChunk,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
  type Texture,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "../../lib/vendor/meshopt-decoder.js";
import type { Archivos } from "./archivos";
import { abrirEntorno } from "./entorno";
import { FILA, TAN } from "./guion";
import { PLATO, crearTexturas, vestir } from "./materiales";
import { AROS, geometriaMuelle, materialMuelle } from "./muelle";
import { TOTAL, type Pose } from "./pose";

const MUELLES = [-0.15, -0.075, 0, 0.075, 0.15];
const ANCHO_IDEAL = 16 / 9;
const DETALLE = 3; // más cerca de esto, los muelles se dibujan con su alambre
const EJE = new Vector3(0, 0.36, 0); // punto alrededor del que se inclina la máquina

/* El revelado: respeta los tonos medios y oscuros (el cuero negro conserva su grano) y solo
   comprime las luces altas, sin que los focos se quemen de golpe */
ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace(
  "vec3 CustomToneMapping( vec3 color ) { return color; }",
  /* glsl */ `vec3 CustomToneMapping( vec3 color ) {
    color *= toneMappingExposure;
    float pico = max( color.r, max( color.g, color.b ) );
    if ( pico < 0.66 ) return color;
    float nuevo = 1.0 - 0.1156 / ( pico + 0.34 - 0.66 );
    return mix( vec3( nuevo ), color * nuevo / pico, 1.0 / ( 0.12 * ( pico - nuevo ) + 1.0 ) );
  }`,
);

/* Puntos por píxel: siempre los mismos, parada o en marcha, porque cambiarlos da un tirón. Solo
   suben al ampliar con los dedos. `MEGAS`: tope en millones, para no agotar la memoria del móvil */
const NITIDEZ = 3;
const MEGAS = 4.6;
const REPOSO = 180; // milisegundos sin moverse
const MARGEN = 0.1; // lo que se dibuja de más alrededor al ampliar

/** `calma`: espera a un buen momento para trabajar (con la página quieta). Los scripts de fotos no la necesitan */
type Opciones = { ligero: boolean; calma?: () => Promise<void> };
const deMuelle = (nodo: string) => nodo === "muelle" || nodo.startsWith("espiral");

export async function crearEscena(canvas: HTMLCanvasElement, pose: Pose, { ligero, calma = async () => {} }: Opciones, archivos: Archivos) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // en producción solo sirve para esperar a la GPU
  renderer.toneMapping = CustomToneMapping;
  renderer.toneMappingExposure = 0.52;
  renderer.setClearColor(0xf6f3ec, 0);
  /* Nunca por debajo de 1,5: en pantallas de densidad 1 los cantos finos de acero dentan */
  let enMarcha = MathUtils.clamp(window.devicePixelRatio, 1.5, ligero ? 2 : NITIDEZ);
  const plena = enMarcha;
  renderer.setPixelRatio(enMarcha);

  const escena = new Scene();
  const camara = new PerspectiveCamera(24, 1, 0.3, 70);

  await calma();
  const [reflejo, gltf] = await Promise.all([
    abrirEntorno(archivos.reflejos),
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder as never).parseAsync(archivos.modelo, ""),
  ]);
  await calma();
  const texturas = crearTexturas(archivos.imagenes, renderer.capabilities.getMaxAnisotropy());
  escena.environment = reflejo;
  gltf.scene.updateMatrixWorld(true);

  /* Cada pieza del modelo pasa a ser una malla con una instancia por máquina (muelles: cinco) */
  type Pieza = { malla: InstancedMesh; nodo: string; avance: InstancedBufferAttribute; lado: InstancedBufferAttribute };
  const piezas: Pieza[] = [];
  const instancia = (geometria: BufferGeometry, material: Material, nodo: string) => {
    const cuantas = deMuelle(nodo) ? TOTAL * MUELLES.length : TOTAL;
    const avance = new InstancedBufferAttribute(new Float32Array(cuantas), 1);
    const lado = new InstancedBufferAttribute(new Float32Array(cuantas), 1);
    geometria.setAttribute("avance", avance);
    geometria.setAttribute("lado", lado);
    const malla = new InstancedMesh(geometria, material, cuantas);
    malla.frustumCulled = false;
    piezas.push({ malla, nodo, avance, lado });
    escena.add(malla);
    return malla;
  };
  let aros: InstancedMesh | undefined;
  for (const nodo of ["base", "carro", "muelle", "cuerdas"]) {
    gltf.scene.getObjectByName(nodo)?.traverse((objeto) => {
      if (!(objeto instanceof Mesh)) return;
      aMetros(objeto); // las piezas se mueven en el sombreador, que trabaja en metros
      const original = objeto.material as Material;
      const malla = instancia(objeto.geometry, vestir(original, nodo, texturas), nodo);
      if (original.name === "aro") aros = malla;
    });
  }
  instancia(geometriaMuelle(true, !ligero), materialMuelle(true), "espiral");
  instancia(geometriaMuelle(false, false), materialMuelle(false), "espiral-lejos");
  const sombra = crearSombra(texturas.sombra);
  escena.add(sombra);

  /* ── Colocar ── */
  const maquinas = Array.from({ length: TOTAL }, () => new Matrix4());
  const gesto = new Matrix4();
  const total = new Matrix4();
  const tinte = new Color();
  const inclina = new Euler();
  const vuelta = new Quaternion();
  const uno = new Vector3(1, 1, 1);
  const sitio = new Vector3();
  const fuerza = sombra.geometry.attributes.fuerza as InstancedBufferAttribute;

  function colocar() {
    /* Mientras no se separan, las otras tres están dentro de la primera: no se dibujan. En los
       primeros centímetros solo asomarían cantos sueltos */
    const puestas = maquinas.map((_, i) => i).filter((i) => !i || Math.abs(FILA[i]) * pose.sale[i] > 0.07);
    /* Solo la primera viaja por el aire; las demás salen de su costado, ya en el suelo */
    inclina.set(MathUtils.degToRad(pose.ladea), MathUtils.degToRad(pose.vira), MathUtils.degToRad(pose.cabecea), "YZX");
    sitio.copy(EJE).applyEuler(inclina).negate().add(EJE);
    sitio.y += pose.vuela;
    maquinas[0].compose(sitio, vuelta.setFromEuler(inclina), uno);
    const suelo = 1 - pose.vuela / 0.5 - (Math.abs(pose.cabecea) + Math.abs(pose.ladea)) / 9;
    puestas.forEach((i, n) => {
      const lado = FILA[i] * pose.sale[i];
      if (i) maquinas[i].makeTranslation(0, 0, lado);
      sombra.setMatrixAt(n, gesto.makeTranslation(0, 0, lado));
      /* En el aire no hay sombra: se va cerrando al bajar */
      fuerza.setX(n, i ? Math.min(1, Math.abs(lado)) : MathUtils.clamp(suelo, 0, 1) ** 1.6);
    });
    sombra.count = puestas.length;
    sombra.instanceMatrix.needsUpdate = fuerza.needsUpdate = true;
    const cerca = pose.lejos / aumento < DETALLE;
    for (const { malla, nodo, avance, lado } of piezas) {
      let n = 0;
      malla.visible = nodo === "espiral" ? cerca : nodo === "espiral-lejos" ? !cerca : true;
      if (!malla.visible) continue;
      for (const i of puestas) {
        const carro = pose.carro[i];
        for (const [k, z] of deMuelle(nodo) ? MUELLES.entries() : [[0, 0]]) {
          if (malla === aros) malla.setColorAt(n, tinte.set(AROS[k]));
          avance.setX(n, carro);
          lado.setX(n, FILA[i] * pose.sale[i]);
          malla.setMatrixAt(n++, total.multiplyMatrices(maquinas[i], gesto.makeTranslation(nodo === "carro" ? -carro : 0, 0, z)));
        }
      }
      malla.count = n;
      malla.instanceMatrix.needsUpdate = true;
      if (malla.instanceColor) malla.instanceColor.needsUpdate = true;
      avance.needsUpdate = lado.needsUpdate = true;
    }
  }

  /* ── Encuadrar ── */
  const mirada = new Vector3();
  let abre = 1;
  const medida = new Vector2();
  /* Al ampliar la página con los dedos solo se dibuja lo que se ve, con todos los puntos */
  let aumento = 1;
  const recorte = new Matrix4();

  function encuadrar() {
    const giro = MathUtils.degToRad(pose.giro);
    const alto = MathUtils.degToRad(pose.alto);
    mirada.set(pose.x, pose.y, pose.z);
    camara.position
      .set(Math.cos(alto) * Math.cos(giro), Math.sin(alto), Math.cos(alto) * Math.sin(giro))
      .multiplyScalar(pose.lejos)
      .add(mirada);
    camara.lookAt(mirada);
    camara.fov = MathUtils.radToDeg(2 * Math.atan(TAN * abre));
    camara.updateProjectionMatrix();
    camara.projectionMatrix.elements[8] -= pose.aLado;
    camara.projectionMatrix.elements[9] -= pose.arriba;
    if (aumento > 1) camara.projectionMatrix.premultiply(recorte);
    camara.projectionMatrixInverse.copy(camara.projectionMatrix).invert();
  }

  function medir() {
    const [ancho, alto] = [canvas.clientWidth, canvas.clientHeight];
    if (!ancho || !alto) return;
    if (ancho !== medida.x || alto !== medida.y) renderer.setSize(ancho, alto, false);
    medida.set(ancho, alto);
    camara.aspect = ancho / alto;
    /* En pantallas poco anchas se abre un poco más, para que la máquina no pise el texto */
    abre = camara.aspect < 1 ? 1 / Math.min(camara.aspect, 0.5) : Math.max(1, ANCHO_IDEAL / camara.aspect) ** 1.5;
    pide();
  }

  /* ── Dibujar solo cuando hace falta ── */
  let fotograma = 0;
  let visible = true;
  let lista = false; // antes de tiempo, un solo fotograma obligaría a compilar todos los materiales de golpe

  /* Si el dispositivo no llega a unos 50 fotogramas por segundo, se dibuja con menos puntos mientras se mueve. Si ni así
     mejora, el freno no era la GPU (ahorro de batería, por ejemplo) y se devuelve la nitidez. */
  let [previo, media, cuentas, antes, vigilando] = [0, 0, 0, 0, true];
  function vigila(ahora: number) {
    const ms = ahora - previo;
    previo = ahora;
    if (!vigilando || ms > 120) return; // tras una pausa no cuenta
    media = cuentas++ ? media + (ms - media) * 0.07 : ms;
    if (cuentas < 45) return;
    if (antes && media > antes * 0.88) {
      enMarcha /= 0.75;
      vigilando = false;
    } else if (media > 21 && enMarcha * 0.75 >= 1) {
      antes = media;
      enMarcha *= 0.75;
    } else antes = 0;
    cuentas = 0;
  }

  function dibuja(ahora = 0) {
    fotograma = 0;
    if (ahora) vigila(ahora);
    if (aumento > 1) {
      aumento = 1;
      canvas.style.transform = "";
    }
    pinta(enMarcha);
    descansa();
  }

  function pinta(nitidez: number) {
    if (Math.abs(renderer.getPixelRatio() - nitidez) > 0.01) renderer.setPixelRatio(nitidez);
    colocar();
    encuadrar();
    renderer.render(escena, camara);
  }

  /* ── Al quedarse quieta se afina, si está ampliada o si el dispositivo iba justo ── */
  let reposo = 0;
  function descansa() {
    clearTimeout(reposo);
    reposo = window.setTimeout(afina, REPOSO);
  }

  function afina() {
    if (!visible || document.hidden || fotograma) return;
    if (acerca()) pinta(Math.max(plena, Math.min(window.devicePixelRatio, Math.sqrt(((ligero ? 2 : MEGAS) * 1e6) / (medida.x * medida.y)))));
    else if (plena > renderer.getPixelRatio() + 0.01) pinta(plena);
  }

  /** Si la página está ampliada, pone el lienzo justo sobre el trozo que se ve. */
  function acerca() {
    const vista = window.visualViewport;
    if (!vista || vista.scale < 1.05) return false;
    canvas.style.transform = "";
    const caja = canvas.getBoundingClientRect();
    const tramo = (inicio: number, largo: number, total: number) => {
      const desde = Math.max(0, inicio - largo * MARGEN);
      return [desde, Math.min(total, inicio + largo * (1 + MARGEN)) - desde];
    };
    const [x, ancho] = tramo(vista.offsetLeft - caja.left, vista.width, medida.x);
    const [y, alto] = tramo(vista.offsetTop - caja.top, vista.height, medida.y);
    if (ancho <= 0 || alto <= 0) return false;
    const [a, b] = [medida.x / ancho, medida.y / alto];
    recorte.set(a, 0, 0, a - 1 - (2 * x) / ancho, 0, b, 0, 1 - b + (2 * y) / alto, 0, 0, 1, 0, 0, 0, 0, 1);
    aumento = Math.max(a, b, 1.001);
    canvas.style.transform = `translate(${x}px, ${y}px) scale(${1 / a}, ${1 / b})`;
    return true;
  }

  /* Mientras los dedos se mueven vuelve el lienzo entero: así nunca falta un trozo */
  const alAmpliar = () => {
    if (aumento > 1) pide();
    else if ((window.visualViewport?.scale ?? 1) > 1.05) descansa();
  };
  window.visualViewport?.addEventListener("resize", alAmpliar);
  window.visualViewport?.addEventListener("scroll", alAmpliar);

  function pide() {
    if (!fotograma && lista && visible && !document.hidden) fotograma = requestAnimationFrame(dibuja);
  }

  /** Dibuja ya, en el mismo fotograma en que se ha movido. Pedirlo para el siguiente, desde un
      movimiento continuo, dejaba uno de cada dos sin dibujar. */
  function mueve() {
    if (!lista || !visible || document.hidden) return;
    cancelAnimationFrame(fotograma);
    dibuja(performance.now());
  }

  const alVolver = () => pide();
  document.addEventListener("visibilitychange", alVolver);
  const tamano = new ResizeObserver(medir);
  tamano.observe(canvas);

  medir();
  /* Todo se estrena antes de enseñarlo, cada cosa en su turno: hecho de una vez, el primer
     fotograma con la máquina se quedaba parado más de un segundo */
  const turno = () => new Promise<void>((sigue) => setTimeout(sigue, 16)).then(calma);
  const gl = renderer.getContext() as WebGL2RenderingContext;
  /* Hasta que la GPU acabe con lo pedido: sin esperarla, los estrenos se le amontonan */
  const termina = async () => {
    const aviso = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    for (let i = 0; aviso && i < 40 && gl.getSyncParameter(aviso, gl.SYNC_STATUS) === gl.UNSIGNALED; i++) await turno();
    gl.deleteSync(aviso);
    await turno();
  };
  colocar();
  encuadrar();
  const todas = [texturas.madera, texturas.cuero, texturas.luz.base, texturas.luz.carro, texturas.sombra];
  for (const t of todas) {
    renderer.initTexture(t);
    await turno();
  }
  const cosas: Object3D[] = [];
  escena.traverse((o) => cosas.push(o));
  const mallas = cosas.filter((o): o is Mesh => (o as Mesh).isMesh);
  let viva = true;
  const estrena = async (tanda: Mesh[]) => {
    const programas: Promise<unknown>[] = [];
    for (const malla of tanda) {
      if (!viva) return;
      programas.push(renderer.compileAsync(malla, camara, escena));
      await turno();
    }
    await Promise.all(programas);
    for (const malla of tanda) {
      if (!viva) return;
      const seVen = cosas.map((o) => o.visible);
      const recorta = malla.frustumCulled;
      for (const o of cosas) o.visible = o === malla || !(o as Mesh).isMesh;
      malla.frustumCulled = false;
      if ((malla as InstancedMesh).isInstancedMesh) (malla as InstancedMesh).count ||= 1;
      renderer.render(escena, camara);
      malla.frustumCulled = recorta;
      cosas.forEach((o, i) => (o.visible = seVen[i]));
      await termina();
    }
  };
  await estrena(mallas.filter((m) => m.visible));
  lista = true;
  dibuja();

  return {
    pide,
    mueve,
    /** Fuera de pantalla no se dibuja. */
    muestra(si: boolean) {
      visible = si;
      if (si) pide();
    },
    datos: () => ({
      llamadas: renderer.info.render.calls,
      triangulos: renderer.info.render.triangles,
      fotogramas: renderer.info.render.frame,
      nitidez: renderer.getPixelRatio() * aumento,
    }),
    destruye() {
      cancelAnimationFrame(fotograma);
      clearTimeout(reposo);
      window.visualViewport?.removeEventListener("resize", alAmpliar);
      window.visualViewport?.removeEventListener("scroll", alAmpliar);
      canvas.style.transform = "";
      viva = false;
      visible = false;
      document.removeEventListener("visibilitychange", alVolver);
      tamano.disconnect();
      for (const malla of [...piezas.map((p) => p.malla), sombra]) {
        malla.geometry.dispose();
        (malla.material as Material).dispose();
        malla.dispose();
      }
      for (const t of todas) t.dispose();
      reflejo.dispose();
      renderer.dispose();
    },
  };
}

export type Escena = Awaited<ReturnType<typeof crearEscena>>;

/** Deshace la compresión de posiciones: los vértices quedan en metros reales. */
function aMetros(objeto: Mesh) {
  const g = objeto.geometry;
  const p = g.attributes.position;
  const metros = new Float32Array(p.count * 3);
  const q = new Vector3();
  for (let i = 0; i < p.count; i++) q.fromBufferAttribute(p as never, i).applyMatrix4(objeto.matrixWorld).toArray(metros, i * 3);
  g.setAttribute("position", new BufferAttribute(metros, 3));
}

/** La sombra de cada máquina oscurece la página que tiene debajo: el suelo es la propia web. */
function crearSombra(mapa: Texture) {
  const plano = new PlaneGeometry(PLATO.sombra[0], PLATO.sombra[1]).rotateX(-Math.PI / 2);
  plano.setAttribute("fuerza", new InstancedBufferAttribute(new Float32Array(TOTAL), 1));
  const malla = new InstancedMesh(plano, new ShaderMaterial({
    transparent: true, depthWrite: false, premultipliedAlpha: true,
    uniforms: { mapa: { value: mapa } },
    vertexShader: /* glsl */ `
      attribute float fuerza;
      varying vec2 vUv;
      varying float vFuerza;
      void main() { vUv = vec2(uv.x, 1.0 - uv.y); vFuerza = fuerza; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D mapa;
      varying vec2 vUv;
      varying float vFuerza;
      void main() {
        vec2 borde = smoothstep(vec2(0.0), vec2(0.16, 0.24), vUv) * smoothstep(vec2(0.0), vec2(0.16, 0.24), 1.0 - vUv);
        /* Cuanto más alta está la máquina, más blanda */
        float luz = mix(textureLod(mapa, vUv, 5.0).r, texture2D(mapa, vUv).r, vFuerza);
        float s = (1.0 - luz) * borde.x * borde.y * vFuerza;
        gl_FragColor = vec4(vec3(0.105, 0.078, 0.055) * s * 0.6, s);
      }`,
  }), TOTAL);
  malla.frustumCulled = false;
  malla.renderOrder = -9;
  return malla;
}
