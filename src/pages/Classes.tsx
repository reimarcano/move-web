import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { Link } from "react-router-dom";
import ClipVideo from "../components/ClipVideo";
import { GoogleLogo } from "../components/Reviews";
import { FORMATOS, PERFILES, TESTIMONIOS } from "../data/clases";
import { GOOGLE_RESENAS_URL, reviewsData } from "../data/resenas";
import { VALORACION_PRECIO, VALORACION_WHATSAPP_URL } from "../data/valoracion";
import { usePrefersReducedMotion } from "../hooks/useMediaQuery";
import { useRecorrido } from "../hooks/useRecorrido";

/* ────────────────────────────────────────────
   Clases: foto → grupo → privada → para quién → perfiles → reseñas → valoración.
   Cada sección es una carta a pantalla completa y, con la rueda, un gesto pasa una carta
   (useRecorrido). Solo cuatro tamaños de letra: título, bloque, texto y botón (index.css).
   Sin JavaScript o con movimiento reducido las secciones van una debajo de otra y los
   perfiles se pasan de lado con el dedo o el menú.
   `data-bloque` dice a la analítica desde dónde se abre WhatsApp o se va a precios.
   ──────────────────────────────────────────── */

/* «Fortalece tu *core*» → la palabra clave, en la cursiva de los títulos */
const conCursiva = (texto: string) => texto.split("*").map((parte, i) => (i % 2 ? <em key={i}>{parte}</em> : parte));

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
  arco = false,
  pausado,
  alPausar,
}: {
  id: "grupo" | "privada";
  tono: "piedra" | "oliva";
  titulo: ReactNode;
  arco?: boolean;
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
      data-arco={arco ? "" : undefined}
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
  const menu = useRef<HTMLOListElement>(null);
  const [montada, setMontada] = useState(false);
  const [activo, setActivo] = useState(0);
  const reducido = usePrefersReducedMotion();
  const viva = montada && !reducido;
  const [pausado, setPausado] = useVideoPausado();
  const alternar = useCallback(() => setPausado((p) => !p), [setPausado]);
  const ir = useRecorrido(raiz, viva, setActivo);
  useEffect(() => setMontada(true), []);

  /* En el móvil el menú no cabe entero: el nombre activo se queda a la vista */
  useEffect(() => {
    const lista = menu.current;
    const nombre = lista?.children[activo] as HTMLElement | undefined;
    if (lista && nombre) lista.scrollTo({ left: nombre.offsetLeft - (lista.clientWidth - nombre.offsetWidth) / 2, behavior: "smooth" });
  }, [activo]);

  return (
    <div ref={raiz} className={`cl ${viva ? "cl-viva" : ""}`}>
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
            <h1 id="clases-titulo">
              Clases de Pilates Reformer <em>en Pozuelo.</em>
            </h1>
          </div>
        </section>

        {/* ── Las dos formas de venir ── */}
        <Formato id="grupo" tono="piedra" titulo={<>Clases en <em>grupo reducido.</em></>} arco pausado={pausado} alPausar={alternar} />
      </div>
      <Formato id="privada" tono="oliva" titulo={<>Sesiones <em>privadas.</em></>} pausado={pausado} alPausar={alternar} />

      {/* ── Para quién: el punto de la frase se abre y deja ver los perfiles ── */}
      <section id="para-quien" className="idea" data-tono="crema" data-bloque="para-quien" data-parada aria-labelledby="quien-titulo">
        <div className="idea-escenario">
          <div className="cl-wrap">
            <h2 id="quien-titulo" className="reveal">¿Para quién es el Pilates?</h2>
            <p className="idea-frase reveal reveal-delay-1">
              Cada cuerpo llega con su historia. Empezamos por la tuya<span className="punto" data-punto aria-hidden="true" />
            </p>
          </div>
        </div>
      </section>

      <section
        className="gente"
        data-abre
        data-bloque="perfiles"
        aria-labelledby="gente-titulo"
        style={{ "--cartas": PERFILES.length } as CSSProperties}
      >
        <span className="gente-ancla" data-ancla aria-hidden="true" />
        <div className="gente-escenario" data-escenario>
          <h2 id="gente-titulo" className="sr-only">Pilates según tu deporte, tu trabajo o tu etapa</h2>
          <ul className="pista no-scrollbar" data-pista>
            {PERFILES.map((perfil) => (
              <li key={perfil.id} className={`perfil perfil-${perfil.id}`} data-tono={perfil.tono}>
                <div className="cl-wrap">
                  <div className="perfil-copy">
                    <h3>{perfil.si}…</h3>
                    <ul className="ventajas">
                      {perfil.trabajo.map(([que, cuando]) => (
                        <li key={que}>
                          <strong>{conCursiva(que)}</strong>
                          <span>{cuando}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="perfil-foto" style={{ "--visto": perfil.visto, "--prop": perfil.ancho / perfil.alto } as CSSProperties}>
                  <img
                    src={`/assets/clases/recorte-${perfil.id}.webp`}
                    alt={perfil.alt}
                    width={perfil.ancho}
                    height={perfil.alto}
                    loading="lazy"
                    decoding="async"
                  />
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {/* La línea es el suelo que pisan todos; sobre ella, un punto por perfil */}
          <nav className="suelo" data-tono={PERFILES[activo].tono} aria-label="Elige tu caso">
            <div className="cl-wrap">
              <ol ref={menu} className="no-scrollbar">
                {PERFILES.map((perfil, i) => (
                  <li key={perfil.id}>
                    <button type="button" onClick={() => ir(i)} aria-current={i === activo ? "true" : undefined}>
                      {perfil.nombre}
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </nav>
        </div>
      </section>

      <div className="cierre">
        {/* ── Reseñas: una por cualidad ── */}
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
              <ul className="ventajas">
                {TESTIMONIOS.map(({ id, cualidad }, i) => {
                  const resena = reviewsData.find((r) => r.id === id)!;
                  return (
                    <li key={id} className={`reveal reveal-delay-${i + 1}`}>
                      <strong>{conCursiva(cualidad)}</strong>
                      <blockquote cite={GOOGLE_RESENAS_URL}>«{resena.destacado}»</blockquote>
                      <cite>{resena.name}</cite>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        </div>

        {/* ── Cómo empiezo: la última carta, que se queda antes de dejar paso al pie ── */}
        <div className="val-sitio" data-tope>
          <section id="valoracion" className="val" data-tono="piedra" data-bloque="valoracion" aria-labelledby="valoracion-titulo">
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
      <p className="cl-ia">Las personas de los perfiles son imágenes creadas con IA.</p>
    </div>
  );
}
