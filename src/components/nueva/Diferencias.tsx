import { useRef } from "react";
import { Link } from "react-router-dom";
import { useNaceDelBorde } from "../../hooks/useNaceDelBorde";
import { useReformer } from "./useReformer";

/* Lo que nos hace diferentes: objeto → método → personas.
   Atención: el Reformer baja, se posa y se convierte en cuatro. Ahí termina el 3D.
   Método y acompañamiento: fotos reales, a sangre, que nacen cada una de su borde. */

const VENTAJAS = ["Correcciones individuales.", "Adaptaciones según tu nivel.", "Seguimiento de tu evolución."];

type Imagen = { src: string; srcSet: string; alt: string; width: number; height: number };

/* La misma foto de técnica que ya está en la web */
const METODO: Imagen = {
  src: "/assets/move-pilates-madrid-07-900.webp",
  srcSet: "/assets/move-pilates-madrid-07-900.webp 900w, /assets/move-pilates-madrid-07.webp 1846w",
  alt: "Instructora de MOVE corrigiendo la posición de una alumna con las correas del Reformer",
  width: 1846,
  height: 2560,
};
const ACOMPANA: Imagen = {
  src: "/assets/move-acompana-aro-900.webp",
  srcSet: "/assets/move-acompana-aro-900.webp 900w, /assets/move-acompana-aro.webp 1333w",
  alt: "Una instructora de MOVE sonríe mientras acompaña un ejercicio con el aro de Pilates",
  width: 1333,
  height: 2000,
};

function Foto({ lado, foto }: { lado: "izquierda" | "derecha"; foto: Imagen }) {
  const ref = useRef<HTMLElement>(null);
  useNaceDelBorde(ref, lado);
  return (
    <figure ref={ref} className="df-foto">
      <img {...foto} sizes="(min-width: 900px) 46vw, 100vw" loading="lazy" decoding="async" />
    </figure>
  );
}

export default function Diferencias() {
  const escena = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const fase = useReformer(escena, lienzo);

  return (
    <section className="df" data-bloque="diferencias" aria-labelledby="diferencias-titulo">
      {/* ── Atención ── */}
      <div ref={escena} className="df-atencion" data-fase={fase} data-bloque="atencion">
        <div className="df-aire" aria-hidden="true">
          <canvas ref={lienzo} />
        </div>
        <div className="df-escenario">
          <picture className="df-imagen">
            <source media="(orientation: portrait)" srcSet="/assets/move-atencion-cuatro-vertical.webp" />
            <img src="/assets/move-atencion-cuatro.webp" width={1600} height={900} alt="" loading="lazy" decoding="async" />
          </picture>
          <h2 id="diferencias-titulo" className="df-titulo">
            Lo que nos hace <em>diferentes.</em>
          </h2>
          <div className="df-copy">
            <p className="m-eyebrow">Grupos de máximo 4 personas</p>
            <h3 className="df-h3">
              Cuatro personas. <em>Toda nuestra atención.</em>
            </h3>
            <p className="df-texto">
              Elegimos trabajar en grupos pequeños para poder observar cómo te mueves, corregirte y adaptar cada ejercicio a&nbsp;ti.
            </p>
            <ul>
              {VENTAJAS.map((v) => (
                <li key={v}>{v}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* ── Método y acompañamiento ── */}
      <div className="df-personas">
        <div className="df-pieza df-pieza--metodo" data-bloque="metodo">
          <Foto lado="izquierda" foto={METODO} />
          <div className="df-copy reveal">
            <h3 className="df-h3">
              Cada movimiento tiene <em>un propósito.</em>
            </h3>
            <p className="df-texto">
              Te enseñamos a entender qué estás trabajando, cómo hacerlo y por qué. Para que cada día conozcas un poco mejor tu cuerpo.
            </p>
          </div>
        </div>
        <div className="df-pieza df-pieza--acompana" data-bloque="acompanamiento">
          <Foto lado="derecha" foto={ACOMPANA} />
          <div className="df-copy reveal">
            <h3 className="df-h3">
              Nos importa cómo llegas. <em>Y&nbsp;cómo evolucionas.</em>
            </h3>
            <p className="df-texto">
              Nos gusta saber qué te cuesta, qué disfrutas y celebrar contigo cuando aquello que parecía difícil empieza a salir con naturalidad.
            </p>
            {/* Firma con su retrato: así nadie confunde a Génesis con la instructora de la foto */}
            <div className="df-firma">
              <img src="/assets/genesis-firma.webp" alt="Génesis Romero, fundadora de MOVE Pilates Boutique" width={64} height={64} loading="lazy" decoding="async" />
              <p>
                <strong>Génesis Romero</strong>
                Fundadora de MOVE Pilates Boutique.
              </p>
            </div>
            <Link to="/estudio" className="nv-enlace">Conoce al equipo <span aria-hidden="true">→</span></Link>
          </div>
        </div>
      </div>
    </section>
  );
}
