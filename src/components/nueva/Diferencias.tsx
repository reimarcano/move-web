import { useRef } from "react";
import { Link } from "react-router-dom";
import { useNaceDelBorde } from "../../hooks/useNaceDelBorde";
import { useReformer } from "./useReformer";

/* Lo que nos hace diferentes: objeto → método → personas.
   El Reformer baja, se posa y se convierte en cuatro. Al seguir bajando vuelven a ser una, que cae
   justo sobre el Reformer de la foto del método: del objeto a la persona, sin corte.
   Sin 3D (sin gráficos, con movimiento reducido o con ahorro de datos), imagen y foto se leen seguidas. */

export default function Diferencias() {
  const escena = useRef<HTMLDivElement>(null);
  const escenario = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const marco = useRef<HTMLElement>(null);
  const alumnas = useRef<HTMLElement>(null);
  const fase = useReformer({ seccion: escena, lienzo, marco, escenario });
  useNaceDelBorde(alumnas, "izquierda");

  return (
    <section className="df" data-bloque="diferencias" aria-labelledby="diferencias-titulo">
      <div ref={escena} className="df-escena" data-fase={fase}>
        <div className="df-aire" aria-hidden="true">
          <div className="df-lienzo">
            <canvas ref={lienzo} />
          </div>
        </div>

        {/* ── Atención ── */}
        <div className="df-atencion" data-bloque="atencion">
          <div ref={escenario} className="df-escenario">
            <picture className="df-imagen">
              <source media="(orientation: portrait)" srcSet="/assets/move-atencion-cuatro-vertical.webp" />
              <img src="/assets/move-atencion-cuatro.webp" width={1600} height={900} alt="" loading="lazy" decoding="async" />
            </picture>
            <h2 id="diferencias-titulo" className="df-titulo">
              Lo que nos hace <em>diferentes.</em>
            </h2>
            <div className="df-copy">
              <h3 className="df-h3">
                Cuatro personas. <em>Toda nuestra atención.</em>
              </h3>
              <p className="df-texto">
                Elegimos trabajar en grupos pequeños para poder observar cómo te mueves, corregirte y adaptar cada ejercicio a&nbsp;ti.
              </p>
            </div>
          </div>
        </div>

        {/* ── Método ── */}
        <div className="df-metodo" data-bloque="metodo">
          <div className="df-marco">
            <figure ref={marco} className="df-foto">
              <img
                src="/assets/move-metodo-puente-900.webp"
                srcSet="/assets/move-metodo-puente-900.webp 900w, /assets/move-metodo-puente.webp 1333w"
                sizes="(orientation: portrait) 100vw, 46vw"
                alt="Alumna de MOVE en un puente con una pierna extendida sobre el Reformer, con las manos de la instructora acompañando la postura"
                width={1333}
                height={2000}
                loading="lazy"
                decoding="async"
              />
            </figure>
          </div>
          <div className="df-copy reveal">
            <h3 className="df-h3">
              Cada movimiento tiene <em>un propósito.</em>
            </h3>
            <p className="df-texto">
              Te enseñamos a entender qué estás trabajando, cómo hacerlo y por qué. Para que cada día conozcas un poco mejor tu cuerpo.
            </p>
          </div>
        </div>
      </div>

      {/* ── Acompañamiento ── */}
      <div className="df-acompana" data-bloque="acompanamiento">
        <figure ref={alumnas} className="df-foto">
          <img
            src="/assets/clases/valoracion-900.webp"
            srcSet="/assets/clases/valoracion-900.webp 900w, /assets/clases/valoracion-1700.webp 1700w"
            sizes="(min-width: 900px) 54vw, 100vw"
            alt="Cuatro alumnas conversan y sonríen sobre sus Reformers antes de empezar la clase"
            width={1700}
            height={1785}
            loading="lazy"
            decoding="async"
          />
        </figure>
        <div className="df-copy reveal">
          <h3 className="df-h3">
            Nos importa cómo llegas. <em>Y&nbsp;cómo evolucionas.</em>
          </h3>
          <p className="df-texto">
            Nos gusta saber qué te cuesta, qué disfrutas y celebrar contigo cuando aquello que parecía difícil empieza a salir con naturalidad.
          </p>
          <Link to="/estudio" className="nv-enlace">Conoce nuestro estudio</Link>
        </div>
      </div>
    </section>
  );
}
