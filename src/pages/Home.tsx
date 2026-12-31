import { useState, useCallback } from "react";
import { faqs } from "../data/faqs";

import HeroInmersivo from "../components/HeroInmersivo";
import Reviews from "../components/Reviews";
import PrimeraVez from "../components/PrimeraVez";
import TextoRespira from "../components/TextoRespira";
import PlanesGrupales from "../components/PlanesGrupales";
import FaqItem from "../components/FaqItem";
import Formatos from "../components/reformer3d/Formatos";
import { useReformer3D } from "../data/reformer3d";
import { MENSAJES, whatsappUrl } from "../data/whatsapp";

/* ────────────────────────────────────────────
   Constants
   ──────────────────────────────────────────── */

const WHATSAPP_URL = whatsappUrl(MENSAJES.dudas);

/* ────────────────────────────────────────────
   Feature cards data
   ──────────────────────────────────────────── */

const features = [
  {
    icon: "/ELEMENTOS DE MARCA MOVE-clases grupales.png",
    iconAlt: "Elemento visual de MOVE para clases grupales",
    iconSize: 150,
    title: "Máximo 4 personas",
    description: "Grupos reducidos de máximo 4 personas para un acompañamiento cercano y consciente.",
  },
  {
    icon: "/ELEMENTOS DE MARCA MOVE-sesiones privadas.png",
    iconAlt: "Elemento visual de MOVE para sesiones privadas",
    iconSize: 86,
    title: "Sesiones privadas",
    description: "Atención personalizada, adaptada a tu ritmo, tus objetivos y tu momento vital.",
  },
  {
    icon: "/ELEMENTOS DE MARCA MOVE-atencion personalizada.png",
    iconAlt: "Elemento visual de MOVE para atención personalizada",
    iconSize: 130,
    title: "Atención personalizada",
    description: "Técnica, cuidado y sensibilidad en cada sesión de Pilates Reformer.",
  },
];

/* ────────────────────────────────────────────
   Home page
   ──────────────────────────────────────────── */

export default function Home() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const ordenReformer = useReformer3D();

  const toggleFaq = useCallback((index: number) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  }, []);

  return (
    <div className="w-full inicio">
      {/* ── Portada inmersiva ── */}
      <HeroInmersivo />

      {/* Telón: todo lo que sigue a la portada sube sobre ella como una sola hoja.
          La envuelve entera porque la primera sección puede medir menos que la pantalla.
          Orden: por qué MOVE → cómo se empieza → tarifas → quién hay detrás → reseñas → dudas.
          Fondos: dos cintas marrones nunca quedan separadas solo por una franja crema. */}
      <div className="chapter-sheet">
        {/* ── Lo que nos hace diferentes ── */}
        {ordenReformer ? (
          <Formatos key={ordenReformer} orden={ordenReformer} />
        ) : (
          <section className="m-section">
            <div className="m-head">
              <span className="m-eyebrow reveal">La experiencia MOVE</span>
              <h2 className="m-title reveal reveal-delay-1">
                Lo que nos hace <em>diferentes.</em>
              </h2>
            </div>

            <div className="ft-grid">
              {features.map((feature, index) => (
                <div
                  key={feature.title}
                  className={`ft-item reveal reveal-delay-${index + 1}`}
                  style={{ "--i": index } as React.CSSProperties}
                >
                  <div className="ft-icon">
                    {/* El círculo se dibuja desde un punto, como el muelle de la portada */}
                    <svg className="ft-ring" viewBox="0 0 92 92" aria-hidden="true">
                      <circle cx="46" cy="46" r="45.5" pathLength={1} />
                    </svg>
                    <img
                      src={feature.icon}
                      alt={feature.iconAlt}
                      width={feature.iconSize}
                      height={feature.iconSize}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <h3 className="m-title-sm">{feature.title}</h3>
                  <p className="m-text">{feature.description}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── ¿Primera vez en MOVE? (clase de valoración) ── */}
        <PrimeraVez />

        {/* ── Planes de clases grupales ── */}
        <PlanesGrupales />

        {/* ── Nuestra filosofía ── */}
        <section className="m-section m-band ph-band">
          <span className="m-eyebrow m-eyebrow-light reveal">Nuestra filosofía</span>
          <TextoRespira
            as="h2"
            className="m-quote"
            text="“Move no es solo un estudio de Pilates Reformer, es un refugio en Pozuelo de Alarcón diseñado con intención, sensibilidad y propósito. Un espacio donde cada detalle está pensado para invitarte a reconectar contigo.”"
          />
          <div className="ph-sign reveal reveal-delay-2">
            <picture className="ph-photo">
              <source srcSet="/assets/foto-genesis.webp" type="image/webp" />
              <img
                src="/assets/foto-genesis.jpg"
                alt="Retrato de Génesis Romero, fundadora de MOVE Pilates Boutique"
                width={192}
                height={192}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
              />
            </picture>
            <p className="ph-name">Génesis Romero</p>
            <span className="m-eyebrow m-eyebrow-light">Fundadora de MOVE</span>
          </div>
        </section>

        {/* ── Reseñas (en arena: así alterna con preguntas, en crema, e Instagram, en arena) ── */}
        <div className="bg-arena">
          <Reviews />
        </div>

        {/* ── Preguntas frecuentes ── */}
        <section className="m-section">
          {/* Dos columnas editoriales: la cabecera queda fija mientras se lee la lista */}
          <div className="fq-layout">
            <div className="fq-aside">
              <span className="m-eyebrow reveal">Antes de empezar</span>
              <h2 className="m-title reveal reveal-delay-1">
                Preguntas <em>frecuentes.</em>
              </h2>
              <div className="fq-contact reveal reveal-delay-2">
                <p className="m-closing">¿Tienes más preguntas?</p>
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary"
                  aria-label="Escríbenos por WhatsApp para más información"
                >
                  Escríbenos por WhatsApp
                </a>
              </div>
            </div>

            <div className="fq-list">
              {faqs.map((faq, index) => (
                <FaqItem
                  key={index}
                  faq={faq}
                  index={index}
                  isOpen={openIndex === index}
                  onToggle={() => toggleFaq(index)}
                />
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
