import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import GaleriaBarrido from '../components/GaleriaBarrido';
import GaleriaProfunda from '../components/GaleriaProfunda';
import {
  APERTURA_ESTUDIO,
  columnasEstudio,
  fotosProfundas,
  galeriaEstudio,
  GENESIS,
  INTRO_ESTUDIO,
  laminasEstudio,
  WHATSAPP_VISITA,
} from '../data/estudio';
import { VALORACION_WHATSAPP_URL } from '../data/valoracion';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { useRecorrido } from '../hooks/useRecorrido';

/* ────────────────────────────────────────────
   Nuestro estudio
   1. Portada: el título y, debajo, las fotos del espacio en una cuadrícula con profundidad.
   2. Quién te guía: Génesis sube sobre la galería como una carta a pantalla completa.
   3. La galería: clases, estudio e Instagram en fotos verticales que se barren de lado. La
      última hoja lleva al perfil, así que esta página no usa la galería de Instagram del Layout.
   La portada se recorre con el scroll de siempre; desde Génesis, en ordenador, se pasa de carta
   en carta, como en Clases (useRecorrido). Sin JavaScript o con
   movimiento reducido las secciones van una debajo de otra.
   `data-bloque` dice a la analítica desde dónde se abre WhatsApp.
   ──────────────────────────────────────────── */

export default function NuestroEstudio() {
  const raiz = useRef<HTMLDivElement>(null);
  const [montada, setMontada] = useState(false);
  const reducido = usePrefersReducedMotion();
  const viva = montada && !reducido;
  useRecorrido(raiz, viva);
  useEffect(() => setMontada(true), []);

  return (
    <div ref={raiz} className={`es ${viva ? 'es-viva' : ''}`}>
      {/* El título se marcha por arriba, la galería llena la pantalla y Génesis sube por encima */}
      <div>
        <section className="ap" data-bloque="apertura" aria-labelledby="estudio-titulo">
          <div className="es-portada">
            <span className="m-eyebrow reveal">{APERTURA_ESTUDIO.antetitulo}</span>
            <h1 id="estudio-titulo" className="reveal reveal-delay-1">
              Un espacio pensado <em>con intención.</em>
            </h1>
            <p className="m-text reveal reveal-delay-2">{INTRO_ESTUDIO}</p>
            <div className="reveal reveal-delay-3">
              <a className="btn-primary" href={VALORACION_WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                Reserva tu clase de valoración
              </a>
            </div>
          </div>
        </section>

        <GaleriaProfunda
          fotos={fotosProfundas}
          laminas={laminasEstudio}
          columnas={columnasEstudio}
          etiqueta="El estudio MOVE en fotos"
        />

        <section className="m-band es-guide" data-carta data-parada data-cabe aria-labelledby="genesis-titulo">
          <figure className="es-guide-photo">
            <img src={GENESIS.foto} alt={GENESIS.alt} loading="lazy" decoding="async" />
          </figure>
          <div className="es-guide-copy">
            <span className="m-eyebrow m-eyebrow-light reveal">{GENESIS.rol}</span>
            <h2 id="genesis-titulo" className="m-title m-title-light reveal reveal-delay-1">
              {GENESIS.nombre} <em>{GENESIS.apellido}</em>
            </h2>
            <p className="m-text reveal reveal-delay-2">{GENESIS.texto}</p>
            {import.meta.env.HOME_NUEVA && <p className="m-quote es-filosofia reveal reveal-delay-3">{GENESIS.filosofia}</p>}
          </div>
        </section>
      </div>

      {/* Clases, estudio e Instagram en una sola galería */}
      <GaleriaBarrido hojas={galeriaEstudio} />

      <section className="m-section es-cierre" data-bloque="visita" aria-label="Visita el estudio">
        <div className="m-foot reveal">
          <p className="m-closing">¿Quieres conocer el estudio en persona?</p>
          <a href={WHATSAPP_VISITA} target="_blank" rel="noopener noreferrer" className="btn-primary">
            Escríbenos por WhatsApp
          </a>
          <p className="es-direccion">
            Av. de Europa, 31, local 7 · Pozuelo de Alarcón · <Link to="/contacto">Cómo llegar</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
