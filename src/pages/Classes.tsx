import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { Link } from "react-router-dom";
import Actividades from "../components/Actividades";
import ClipVideo from "../components/ClipVideo";
import { GoogleLogo } from "../components/Reviews";
import { FORMATOS, TESTIMONIOS } from "../data/clases";
import { GOOGLE_RESENAS_URL, reviewsData } from "../data/resenas";
import { VALORACION_PRECIO, VALORACION_WHATSAPP_URL } from "../data/valoracion";
import { usePrefersReducedMotion } from "../hooks/useMediaQuery";
import { useRecorrido } from "../hooks/useRecorrido";
import { conCursiva } from "../lib/conCursiva";

/* ────────────────────────────────────────────
   Clases: foto → grupo → privada → para quién → actividades → reseñas → valoración.
   Cada sección es una carta a pantalla completa: la página sigue a la rueda y se posa siempre
   en una entera (useRecorrido). Solo cuatro tamaños de letra: título, bloque, texto y botón
   (index.css). Sin JavaScript o con movimiento reducido las secciones van una debajo de otra.
   `data-bloque` dice a la analítica desde dónde se abre WhatsApp o se va a precios.
   ──────────────────────────────────────────── */

/* El vídeo se mueve solo: hay que poder pararlo. Con movimiento reducido o ahorro de datos
   empieza parado. Hasta saberlo (`null`) no se reproduce nada. */
function useVideoPausado() {
  const [pausado, setPausado] = useState<boolean | null>(null);
  useEffect(() => {
    const conexion = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    setPausado(window.matchMedia("(prefers-reduced-motion: reduce)").matches || conexion?.saveData === true);
  }, []);
  return [pausado, setPausado] as const;
}

function Formato({
  id,
  tono,
  titulo,
  carta = false,
  pausado,
  alPausar,
}: {
  id: "grupo" | "privada";
  tono: "piedra" | "oliva";
  titulo: ReactNode;
  carta?: boolean;
  pausado: boolean | null;
  alPausar: () => void;
}) {
  const formato = FORMATOS[id];
  return (
    <section
      id={id}
      className={`fmt fmt-${id}`}
      data-tono={tono}
      data-bloque={id}
      data-carta={carta ? "" : undefined}
      data-parada
      data-cabe
      aria-labelledby={`${id}-titulo`}
    >
      <div className="fmt-video">
        <ClipVideo nombre={id} alt={formato.alt} pausado={pausado !== false} />
      </div>
      <div className="cl-wrap">
        <div className="fmt-copy reveal">
          <h2 id={`${id}-titulo`}>{titulo}</h2>
          <p className="fmt-dato">{formato.dato}</p>
          <p>{formato.texto}</p>
          <p className="fmt-precio">
            <span>{formato.precio}</span>
            <Link
              to="/precios"
              className="cl-enlace"
              aria-label={`Ver precios de las ${id === "grupo" ? "clases en grupo" : "sesiones privadas"}`}
            >
              Ver precios
            </Link>
          </p>
          {pausado !== null && (
            <button type="button" className="fmt-pausa" onClick={alPausar}>
              {pausado ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
              {pausado ? "Reproducir vídeo" : "Pausar vídeo"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

export default function Classes() {
  const raiz = useRef<HTMLDivElement>(null);
  const [montada, setMontada] = useState(false);
  const reducido = usePrefersReducedMotion();
  const viva = montada && !reducido;
  const [pausado, setPausado] = useVideoPausado();
  const alternar = useCallback(() => setPausado((p) => !p), [setPausado]);
  const llevarA = useRecorrido(raiz, viva);
  useEffect(() => setMontada(true), []);

  /* Sin JavaScript es un enlace normal */
  const alEmpezar = (evento: MouseEvent) => {
    evento.preventDefault();
    llevarA("#valoracion");
  };

  return (
    <div ref={raiz} className={`cartas cl ${viva ? "cartas-viva" : ""}`}>
      <div className="telon">
        {/* ── Apertura ── */}
        <section className="ap" data-tono="crema" data-bloque="apertura" aria-labelledby="clases-titulo">
          <div className="ap-foto">
            <img
              src="/assets/clases/apertura-1100.webp"
              srcSet="/assets/clases/apertura-1100.webp 1100w, /assets/clases/apertura-2200.webp 2200w"
              sizes="(min-width: 900px) 100vw, 150vw"
              alt="Alumna de MOVE en plancha sobre el Reformer, a contraluz en el estudio"
              width={2200}
              height={1511}
              fetchPriority="high"
            />
          </div>
          <div className="cl-wrap">
            {/* El mismo titular que en la portada del Home */}
            <h1 id="clases-titulo" className="ap-titular">
              <small>Clases de</small> <span>Pilates</span> <em>Reformer</em> <small>en Pozuelo de Alarcón</small>
            </h1>
          </div>
        </section>

        {/* ── Las dos formas de venir ── */}
        <Formato id="grupo" tono="piedra" titulo={<>Clases en <em>grupo reducido.</em></>} carta pausado={pausado} alPausar={alternar} />
      </div>
      <Formato id="privada" tono="oliva" titulo={<>Sesiones <em>privadas.</em></>} pausado={pausado} alPausar={alternar} />

      {/* ── Para quién ── */}
      <section id="para-quien" className="idea" data-tono="crema" data-bloque="para-quien" data-parada data-cabe aria-labelledby="quien-titulo">
        <div className="cl-wrap">
          <h2 id="quien-titulo" className="reveal">
            <span>Cada cuerpo tiene un objetivo.</span> <span>Descubre lo que el Pilates puede hacer por ti.</span>
          </h2>
        </div>
      </section>

      <section className="gente" data-bloque="perfiles" data-parada data-cabe aria-labelledby="gente-titulo">
        <h2 id="gente-titulo" className="sr-only">Pilates según tu deporte, tu trabajo o tu etapa</h2>
        <Actividades alEmpezar={alEmpezar} />
      </section>

      <div className="cierre">
        {/* ── Reseñas: tres frases sobre cómo es estar en el estudio ── */}
        <div className="voz-sitio" data-parada>
          <section className="voz" data-cabe data-tono="crema" data-bloque="resenas" aria-labelledby="voz-titulo">
            <div className="cl-wrap">
              <div className="voz-cabeza reveal">
                <h2 id="voz-titulo">Lo que dicen <em>nuestros alumnos.</em></h2>
                <a href={GOOGLE_RESENAS_URL} target="_blank" rel="noopener noreferrer" className="voz-google">
                  <GoogleLogo />
                  <span className="cl-enlace">Ver todas en Google</span>
                </a>
              </div>
              <ul className="voces">
                {TESTIMONIOS.map(({ id, frase }, i) => (
                  <li key={id} className={`reveal reveal-delay-${i + 1}`}>
                    <blockquote cite={GOOGLE_RESENAS_URL}>«{conCursiva(frase)}»</blockquote>
                    <cite>{reviewsData.find((r) => r.id === id)!.name}</cite>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>

        {/* ── Cómo empiezo: la última carta ── */}
        <div className="val-sitio" data-parada>
          <section id="valoracion" className="val" data-cabe data-tono="piedra" data-bloque="valoracion" aria-labelledby="valoracion-titulo">
            <div className="val-foto">
              <img
                src="/assets/clases/valoracion-1700.webp"
                srcSet="/assets/clases/valoracion-900.webp 900w, /assets/clases/valoracion-1700.webp 1700w"
                sizes="(min-width: 900px) 58vw, 110vw"
                alt="Cuatro alumnas charlan sentadas en sus Reformer en MOVE"
                width={1700}
                height={1785}
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="cl-wrap">
              <div className="val-copy reveal">
                <h2 id="valoracion-titulo">Empieza por una <em>valoración.</em></h2>
                <p className="val-precio">50 minutos, {VALORACION_PRECIO} €</p>
                <p>
                  Conocemos tu nivel, tus objetivos y cualquier molestia, y te recomendamos el formato que
                  encaja contigo. Si continúas, los {VALORACION_PRECIO} € se descuentan de tu primer bono.
                </p>
                <a
                  href={VALORACION_WHATSAPP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary"
                  aria-label="Reservar valoración por WhatsApp"
                >
                  Reservar valoración
                </a>
                <p className="val-nota">
                  Si estás embarazada, en recuperación o tienes una lesión activa, consúltanos antes de comenzar. Cuando
                  se requiere, trabajamos con alta médica.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
