import TextoRespira from "../TextoRespira";

/* Nuestra filosofía, con el formato de siempre: la frase se enciende al leerla y el retrato se abre
   en círculo. Cierra la página sobre piedra, para que no se confunda con el pie, que es marrón. */
export default function Filosofia() {
  return (
    <section className="m-section ph-band fl" data-bloque="filosofia">
      <span className="m-eyebrow reveal">Nuestra filosofía</span>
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
          />
        </picture>
        <p className="ph-name">Génesis Romero</p>
        <span className="m-eyebrow">Fundadora de MOVE</span>
      </div>
    </section>
  );
}
