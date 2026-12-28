import { useRef } from 'react';
import { Link } from 'react-router-dom';
import RecorridoEstudio from '../components/RecorridoEstudio';
import GaleriaBarrido from '../components/GaleriaBarrido';
import { useNaceDelBorde } from '../hooks/useNaceDelBorde';
import { VALORACION_WHATSAPP_URL } from '../data/valoracion';
import {
  APERTURA_ESTUDIO,
  GENESIS,
  INTRO_ESTUDIO,
  galeriaEstudio,
  recorridoEstudio,
  WHATSAPP_VISITA,
} from '../data/estudio';

/* ────────────────────────────────────────────
   Nuestro estudio · el recorrido
   Aquí las protagonistas son las fotos del espacio (el sello propio de esta página).
   1. El estudio a pantalla completa: hojas de fotos que suben en franjas, como las
      cortinas del ventanal. La primera lleva el título.
   2. Quién te guía: Génesis sube como telón sobre la última hoja.
   3. La galería: clases, estudio e Instagram en fotos verticales que se barren de lado. La
      última hoja lleva al perfil, así que esta página no usa la galería de Instagram del Layout.
   ──────────────────────────────────────────── */

export default function NuestroEstudio() {
  const fotoGenesisRef = useRef<HTMLElement>(null);
  useNaceDelBorde(fotoGenesisRef, 'izquierda');

  return (
    <div className="w-full">
      <RecorridoEstudio escritorio={recorridoEstudio.escritorio} movil={recorridoEstudio.movil}>
        <span className="m-eyebrow m-eyebrow-light">{APERTURA_ESTUDIO.antetitulo}</span>
        <h1 className="recorrido__titulo">
          Un espacio pensado <em>con intención.</em>
        </h1>
        <p className="recorrido__intro">{INTRO_ESTUDIO}</p>
        <a className="btn-inverted" href={VALORACION_WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
          Reserva tu clase de valoración
        </a>
      </RecorridoEstudio>

      {/* Quién te guía: cinta marrón con la foto a sangre que nace desde el borde */}
      <section className="m-band es-guide" aria-labelledby="genesis-titulo">
        <figure className="es-guide-photo" ref={fotoGenesisRef}>
          <img src={GENESIS.foto} alt={GENESIS.alt} loading="lazy" decoding="async" />
        </figure>
        <div className="es-guide-copy">
          <span className="m-eyebrow m-eyebrow-light reveal">{GENESIS.rol}</span>
          <h2 id="genesis-titulo" className="m-title m-title-light reveal reveal-delay-1">
            {GENESIS.nombre} <em>{GENESIS.apellido}</em>
          </h2>
          <p className="m-text reveal reveal-delay-2">{GENESIS.texto}</p>
        </div>
      </section>

      {/* Clases, estudio e Instagram en una sola galería */}
      <GaleriaBarrido hojas={galeriaEstudio} />

      <section className="m-section es-cierre" aria-label="Visita el estudio">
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
