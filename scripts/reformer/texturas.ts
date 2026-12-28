/* Texturas propias, calculadas en la tarjeta gráfica dentro de horno.html (sin fotos de terceros):
   · madera — color del haya barnizada: aguas de corte, bandas y las motas cortas típicas del haya.
              El alfa no se usa; la rugosidad sale de la luminosidad.
   · cuero  — relieve del tapizado: grano irregular, pliegues finos y poro. Rojo y verde, la
              normal; azul, la altura (el fondo del grano es más oscuro y más mate).
   Las dos se repiten sin costura. */

import { GLSL3, Mesh, OrthographicCamera, PlaneGeometry, RawShaderMaterial, Scene, WebGLRenderer } from "three";

const COMUN = /* glsl */ `
  precision highp float; in vec2 vUv; out vec4 c;
  vec2 azar2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
  float azar(vec2 p) { return fract(sin(dot(p, vec2(41.31, 289.17))) * 43758.5453); }
  /* Ruido que se repite cada n celdas */
  float ruido(vec2 p, vec2 n) {
    vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    #define A(x, y) azar(mod(i + vec2(x, y), n))
    return mix(mix(A(0, 0), A(1, 0), f.x), mix(A(0, 1), A(1, 1), f.x), f.y);
  }
  float capas(vec2 uv, vec2 n) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * ruido(uv * n, n); n *= 2.0; a *= 0.5; } return s / 0.9375; }
`;

const MADERA = /* glsl */ `${COMUN}
  void main() {
    vec2 uv = vUv;
    /* Aguas: curvas de nivel de una superficie muy estirada en el sentido de la veta */
    float relieve = capas(uv, vec2(1.0, 4.0)) + 0.16 * capas(uv + 0.37, vec2(2.0, 13.0));
    float agua = relieve * 11.0 + 0.3 * ruido(uv * vec2(5.0, 90.0), vec2(5.0, 90.0));
    float f = fract(agua);
    float linea = smoothstep(0.0, 0.72, f) * (1.0 - smoothstep(0.82, 1.0, f)); // crece despacio y corta
    float banda = capas(uv + 0.11, vec2(1.0, 7.0));
    float fibra = ruido(uv * vec2(14.0, 420.0), vec2(14.0, 420.0)) * 0.6 + ruido(uv * vec2(40.0, 760.0), vec2(40.0, 760.0)) * 0.4;
    vec3 claro = vec3(0.700, 0.482, 0.312), oscuro = vec3(0.490, 0.290, 0.165), rosa = vec3(0.640, 0.412, 0.262);
    vec3 col = mix(claro, rosa, smoothstep(0.3, 0.75, banda));
    col = mix(col, oscuro, linea * (0.05 + 0.26 * capas(uv + 0.7, vec2(2.0, 6.0))));
    col *= 1.0 + (fibra - 0.5) * 0.12;
    /* Motas del haya: trazos cortos y oscuros, en dos tamaños */
    float mota = 0.0;
    for (int k = 0; k < 3; k++) {
      vec2 n = k == 0 ? vec2(150.0, 260.0) : k == 1 ? vec2(210.0, 340.0) : vec2(96.0, 210.0);
      vec2 p = uv * n, i = floor(p);
      for (int x = -1; x <= 1; x++) {
        vec2 celda = i + vec2(x, 0); vec2 h = azar2(mod(celda, n) + float(k) * 17.0);
        if (h.x > 0.45) continue;
        vec2 d = p - celda - vec2(0.5 + (h.y - 0.5) * 0.9, 0.3 + 0.4 * fract(h.x * 91.7));
        mota = max(mota, (1.0 - smoothstep(0.2, 0.62, abs(d.x))) * (1.0 - smoothstep(0.05, 0.24, abs(d.y))) * (0.35 + 0.65 * fract(h.y * 57.3)));
      }
    }
    col *= mix(vec3(1.0), vec3(0.74, 0.62, 0.52), mota * 0.7);
    c = vec4(pow(col, vec3(1.0 / 2.2)), 1.0);
  }`;

const CUERO = /* glsl */ `${COMUN}
  /* Celdas irregulares: distancia a la frontera, y un valor propio de cada grano */
  vec2 celdas(vec2 uv, vec2 n) {
    vec2 p = uv * n, i = floor(p); float a = 9.0, b = 9.0; vec2 mia = vec2(0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 k = i + vec2(x, y); vec2 o = azar2(mod(k, n)); float d = length(p - k - 0.08 - 0.84 * o);
      if (d < a) { b = a; a = d; mia = o; } else b = min(b, d);
    }
    return vec2(b - a, fract(mia.x * 7.3 + mia.y * 3.1));
  }
  float altura(vec2 uv) {
    /* La piel no es una rejilla: el grano se estira y se tuerce */
    vec2 tuerce = vec2(capas(uv, vec2(5.0)), capas(uv + 0.43, vec2(5.0))) - 0.5;
    vec2 q = uv + tuerce * 0.05;
    vec2 g = celdas(q, vec2(38.0, 46.0));
    /* Granos bajos y anchos, casi planos por arriba, separados por surcos finos */
    float grano = smoothstep(0.0, 0.3, g.x) * (0.8 + 0.2 * g.y);
    float menudo = smoothstep(0.0, 0.4, celdas(q + 0.17, vec2(84.0, 92.0)).x);
    float r = abs(capas(q + tuerce * 0.05, vec2(5.0, 4.0)) - 0.5);
    float pliegue = smoothstep(0.0, 0.02, r);
    return 0.5 * grano + 0.12 * menudo * grano + 0.14 * pliegue + 0.55 * capas(uv, vec2(3.0));
  }
  void main() {
    float e = 1.0 / 640.0, h = altura(vUv);
    vec2 g = vec2(altura(fract(vUv + vec2(e, 0.0))) - altura(fract(vUv - vec2(e, 0.0))), altura(fract(vUv + vec2(0.0, e))) - altura(fract(vUv - vec2(0.0, e)))) * 0.5;
    vec3 n = normalize(vec3(-g * 2.4, 1.0));
    /* El tercer canal no repite la normal (se deduce de las otras dos): guarda el fondo del grano */
    c = vec4(n.xy * 0.5 + 0.5, clamp(h - 0.55 * capas(vUv, vec2(3.0)) + 0.1, 0.0, 1.0), 1.0);
  }`;

export function pintarTexturas() {
  const renderer = new WebGLRenderer({ preserveDrawingBuffer: true });
  renderer.outputColorSpace = "srgb-linear"; // el sombreador ya escribe el valor final
  const saca = (fragmento: string, ancho: number, alto: number, calidad: number) => {
    renderer.setSize(ancho, alto, false);
    const escena = new Scene();
    escena.add(new Mesh(new PlaneGeometry(2, 2), new RawShaderMaterial({
      glslVersion: GLSL3, depthTest: false, fragmentShader: fragmento,
      vertexShader: "in vec3 position; in vec2 uv; out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    })));
    renderer.render(escena, new OrthographicCamera());
    return renderer.domElement.toDataURL("image/webp", calidad);
  };
  return { madera: saca(MADERA, 1024, 1024, 0.8), cuero: saca(CUERO, 640, 640, 0.7) };
}
