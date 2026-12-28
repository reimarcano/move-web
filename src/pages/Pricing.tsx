import { useRef, type ReactNode } from 'react';
import { MessageCircle } from 'lucide-react';
import Reviews from '../components/Reviews';
import FichaValoracion from '../components/FichaValoracion';
import PlanColumnas from '../components/PlanColumnas';
import { VALORACION_WHATSAPP_URL } from '../data/valoracion';
import { bonoWhatsappUrl, bonosPrivados, planesGrupales, planWhatsappUrl } from '../data/planes';
import { useNaceDelBorde } from '../hooks/useNaceDelBorde';
import { MENSAJES, whatsappUrl } from '../data/whatsapp';

const WHATSAPP_URL = whatsappUrl(MENSAJES.elegirPlan);

interface SeccionProps {
  titulo: string;
  italica: string;
  subtitulo: string;
  nota?: string;
  children: ReactNode;
}

/* Cabecera centrada como en el Home, columnas de planes debajo y la nota al cierre */
function Seccion({ titulo, italica, subtitulo, nota, children }: SeccionProps) {
  return (
    <section className="pr-seccion">
      <div className="m-head">
        <p className="m-eyebrow reveal">{subtitulo}</p>
        <h2 className="m-title reveal reveal-delay-1">
          {titulo} <em>{italica}.</em>
        </h2>
      </div>
      {children}
      {nota && <p className="pr-note reveal">{nota}</p>}
    </section>
  );
}

export default function Pricing() {
  const fotoRef = useRef<HTMLElement>(null);
  useNaceDelBorde(fotoRef, 'izquierda');

  return (
    <div className="w-full">
      <section className="m-section">
        <div className="m-head">
          <p className="m-eyebrow reveal">Tarifas</p>
          <h1 className="m-title text-display reveal reveal-delay-1">
            Encuentra <em>tu plan.</em>
          </h1>
        </div>

        {/* Primera vez: la misma cinta que en el Home, con la foto a sangre desde el borde */}
        <div className="m-band pv-band pr-band">
          <figure className="pv-photo" ref={fotoRef}>
            <picture>
              <source
                type="image/webp"
                srcSet="/assets/move-pilates-pozuelo-tarifas-800.webp 800w, /assets/move-pilates-pozuelo-tarifas-1400.webp 1400w"
                sizes="(min-width: 900px) 42vw, 100vw"
              />
              <img
                src="/assets/move-pilates-pozuelo-tarifas-1400.jpg"
                alt="Alumna en el Reformer de MOVE Pilates Boutique, Pozuelo de Alarcón"
                loading="lazy"
                decoding="async"
              />
            </picture>
          </figure>

          <div className="pv-copy">
            <span className="m-eyebrow m-eyebrow-light reveal">¿Primera vez en MOVE?</span>
            <h2 className="pv-title reveal reveal-delay-1">
              Tu clase de <em>Valoración.</em>
            </h2>
            <p className="pv-lead reveal reveal-delay-1">
              Tu primera sesión guiada para conocer tu nivel, tu postura y tus objetivos.
            </p>
            <FichaValoracion />
            <p className="pr-band-note reveal">Se abona al reservar y se descuenta de tu primer bono.</p>
            <div className="pv-cta reveal">
              <a
                href={VALORACION_WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="Reservar clase de valoración por WhatsApp"
                className="btn-inverted"
              >
                Reservar mi clase
              </a>
            </div>
          </div>
        </div>

        {/* Tarifas: las mismas columnas que en el Home, para grupales y para privadas */}
        <Seccion titulo="Clases" italica="grupales" subtitulo="Reformer · Máx. 4 personas · 50 min" nota="Validez de 35 días">
          <PlanColumnas planes={planesGrupales} periodo="mes" unidad="clase" enlace={planWhatsappUrl} />
        </Seccion>
        <Seccion titulo="Sesiones" italica="privadas" subtitulo="1:1 en Reformer Torre · 50 min">
          <PlanColumnas planes={bonosPrivados} periodo="bono" unidad="sesión" enlace={bonoWhatsappUrl} />
        </Seccion>

        <p className="pr-legal reveal">
          Todos los planes incluyen descuentos en eventos MOVE. Precios en euros, impuestos incluidos.
        </p>
        <div className="m-foot reveal">
          <p className="m-closing">¿Dudas sobre qué plan elegir?</p>
          <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="btn-outline inline-flex items-center gap-2">
            <MessageCircle size={16} aria-hidden="true" />
            Escríbenos por WhatsApp
          </a>
        </div>
      </section>

      <Reviews />
    </div>
  );
}
