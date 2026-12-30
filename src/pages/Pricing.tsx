import { useEffect, useRef, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import FichaValoracion from '../components/FichaValoracion';
import InstagramFeed from '../components/InstagramFeed';
import PlanColumnas from '../components/PlanColumnas';
import Reviews from '../components/Reviews';
import { bonoWhatsappUrl, bonosPrivados, planesGrupales, planWhatsappUrl } from '../data/planes';
import { VALORACION_WHATSAPP_URL } from '../data/valoracion';
import { MENSAJES, whatsappUrl } from '../data/whatsapp';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { useRecorrido } from '../hooks/useRecorrido';

/* ────────────────────────────────────────────
   Precios: portada con la valoración → grupales → privadas y dudas → reseñas → Instagram.
   Cada sección es una carta a pantalla completa, con el mismo recorrido que Clases
   (useRecorrido). Sin JavaScript o con movimiento reducido van una debajo de otra.
   `data-bloque` dice a la analítica desde dónde se abre WhatsApp.
   ──────────────────────────────────────────── */

const NOTA_LEGAL = 'Todos los planes incluyen descuentos en eventos MOVE. Precios en euros, impuestos incluidos.';

export default function Pricing() {
  const raiz = useRef<HTMLDivElement>(null);
  const [montada, setMontada] = useState(false);
  const reducido = usePrefersReducedMotion();
  const viva = montada && !reducido;
  useRecorrido(raiz, viva);
  useEffect(() => setMontada(true), []);

  return (
    <div ref={raiz} className={`cartas pr ${viva ? 'cartas-viva' : ''}`}>
      {/* La portada se queda fija mientras las grupales suben por encima */}
      <div className="telon">
        <section className="ap pr-ap" data-tono="marron" data-bloque="valoracion" data-cabe aria-labelledby="precios-titulo">
          <figure className="pr-foto">
            <picture>
              <source
                type="image/webp"
                srcSet="/assets/move-pilates-pozuelo-tarifas-800.webp 800w, /assets/move-pilates-pozuelo-tarifas-1400.webp 1400w"
                sizes="(min-width: 901px) 42vw, 100vw"
              />
              <img
                src="/assets/move-pilates-pozuelo-tarifas-1400.jpg"
                alt="Alumna en el Reformer de MOVE Pilates Boutique, Pozuelo de Alarcón"
                fetchPriority="high"
              />
            </picture>
          </figure>

          <div className="pr-copy">
            <h1 id="precios-titulo" className="reveal">
              <span>Encuentra</span> <em>tu plan.</em>
            </h1>
            <p className="m-eyebrow m-eyebrow-light">¿Primera vez en MOVE?</p>
            <h2>
              Tu clase de <em>Valoración.</em>
            </h2>
            <p className="pr-lead">Tu primera sesión guiada para conocer tu nivel, tu postura y tus objetivos.</p>
            <FichaValoracion />
            <div className="pr-reserva">
              <a
                href={VALORACION_WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="Reservar mi clase de valoración por WhatsApp"
                className="btn-inverted"
              >
                Reservar mi clase
              </a>
              <p>Se abona al reservar y se descuenta de tu primer bono.</p>
            </div>
          </div>
        </section>

        <section
          id="grupales"
          className="pr-carta"
          data-tono="piedra"
          data-bloque="tarifas-grupales"
          data-carta
          data-parada
          data-cabe
          aria-labelledby="grupales-titulo"
        >
          <div className="m-head">
            <p className="m-eyebrow reveal">Reformer · Máx. 4 personas · 50 min</p>
            <h2 id="grupales-titulo" className="m-title reveal reveal-delay-1">
              Clases <em>grupales.</em>
            </h2>
          </div>
          <PlanColumnas planes={planesGrupales} periodo="mes" unidad="clase" enlace={planWhatsappUrl} />
          <p className="pr-legal reveal">Validez de 35 días. {NOTA_LEGAL}</p>
        </section>
      </div>

      <section
        id="privadas"
        className="pr-carta"
        data-tono="crema"
        data-bloque="tarifas-privadas"
        data-parada
        data-cabe
        aria-labelledby="privadas-titulo"
      >
        <div className="m-head">
          <p className="m-eyebrow reveal">1:1 en Reformer Torre · 50 min</p>
          <h2 id="privadas-titulo" className="m-title reveal reveal-delay-1">
            Sesiones <em>privadas.</em>
          </h2>
        </div>
        <PlanColumnas planes={bonosPrivados} periodo="bono" unidad="sesión" enlace={bonoWhatsappUrl} />
        <p className="pr-legal reveal">{NOTA_LEGAL}</p>
        <div className="m-foot reveal">
          <p className="m-closing">¿Dudas sobre qué plan elegir?</p>
          <a href={whatsappUrl(MENSAJES.elegirPlan)} target="_blank" rel="noreferrer" className="btn-primary pr-duda">
            <MessageCircle size={16} aria-hidden="true" />
            Escríbenos por WhatsApp
          </a>
        </div>
      </section>

      <div className="pr-sitio" data-tono="piedra" data-bloque="resenas" data-parada data-cabe>
        <Reviews />
      </div>
      <div className="pr-sitio pr-instagram" data-tono="arena" data-parada data-cabe>
        <InstagramFeed />
      </div>
    </div>
  );
}
