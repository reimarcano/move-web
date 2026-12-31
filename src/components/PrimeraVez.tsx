import { useEffect, useRef } from "react";
import { Pause, Play } from "lucide-react";
import { VALORACION_PRECIO, VALORACION_WHATSAPP_URL } from "../data/valoracion";
import { useVideoPausado } from "../hooks/useVideoPausado";
import ClipVideo from "./ClipVideo";

/* Cada paso lleva su dato, siempre con la misma anatomía (etiqueta ··· valor).
   El grupo reducido primero (es lo que nos permite conocerte), la duración después
   y el precio al final, ya en contexto. */
const pasos = [
  {
    titulo: "Te conocemos",
    texto: "Tu nivel, tu postura, tus objetivos y cualquier molestia o lesión.",
    etiqueta: "Grupo",
    dato: "Máx. 4 personas",
  },
  {
    titulo: "Descubres el método",
    texto: "Una sesión guiada y adaptada a tu ritmo para sentir cómo trabaja tu cuerpo.",
    etiqueta: "Duración",
    dato: "50 min",
  },
  {
    titulo: "Te recomendamos tu plan",
    texto: "El que mejor encaja contigo. Si decides continuar, se descuenta de tu primer bono.",
    etiqueta: "Precio",
    dato: `${VALORACION_PRECIO}\u00a0€`,
  },
];

/* Bloque "¿Primera vez en MOVE?" del Home: clase de valoración en cinta marrón a sangre.
   El vídeo va a sangre y nace desde el borde de la pantalla, como el carro del reformer
   al deslizarse; la línea de los pasos avanza con el scroll. */
export default function PrimeraVez() {
  const photoRef = useRef<HTMLElement>(null);
  const stepsRef = useRef<HTMLOListElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [pausado, setPausado] = useVideoPausado();

  useEffect(() => {
    const photo = photoRef.current;
    const steps = stepsRef.current;
    const title = titleRef.current;
    if (!photo || !steps || !title) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const items = Array.from(steps.children) as HTMLElement[];
    const clamp = (v: number) => Math.max(0, Math.min(1, v));
    /* Como el carro del reformer: coge impulso, se desliza y se posa */
    const desliza = (v: number) => 0.5 - 0.5 * Math.cos(Math.PI * v);
    let raf = 0;

    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }),
      { rootMargin: "0px 0px -12% 0px" },
    );
    io.observe(title);

    /* La línea va del centro del 01 al centro del 03, ni un píxel más. Solo cambia si cambia el texto */
    const medirLinea = () => {
      const s = steps.getBoundingClientRect();
      const first = items[0].querySelector(".pv-n")?.getBoundingClientRect();
      const last = items[items.length - 1].querySelector(".pv-n")?.getBoundingClientRect();
      if (!first || !last) return;
      steps.style.setProperty("--line-top", `${(first.top + first.height / 2 - s.top).toFixed(1)}px`);
      steps.style.setProperty("--line-bottom", `${(s.bottom - (last.top + last.height / 2)).toFixed(1)}px`);
    };

    let avance = "";
    const frame = () => {
      raf = 0;
      /* Primero se mide todo y después se escribe: alternarlo obligaba a recolocar la página en cada paso */
      const vh = window.innerHeight;
      const p = photo.getBoundingClientRect();
      const s = steps.getBoundingClientRect();

      if (!reduce) {
        const r = desliza(clamp((vh - p.top) / (vh * 0.85)));
        photo.style.clipPath = `inset(0 ${((1 - r) * 100).toFixed(2)}% 0 0)`;
      }
      const sp = clamp((vh * 0.7 - s.top) / s.height);
      if (sp.toFixed(3) === avance) return;
      avance = sp.toFixed(3);
      steps.style.setProperty("--s", avance);
      items.forEach((li, i) =>
        li.classList.toggle("is-on", sp > (i + 0.15) / items.length || (i === 0 && sp > 0)),
      );
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const tamano = new ResizeObserver(medirLinea);
    tamano.observe(steps);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    frame();

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
      io.disconnect();
      tamano.disconnect();
    };
  }, []);

  return (
    <section className="m-section primera-vez" id="primera-vez" aria-labelledby="primera-vez-titulo">
      <div className="m-band pv-band">
        <div className="pv-copy">
          <span className="m-eyebrow m-eyebrow-light reveal">¿Primera vez en MOVE?</span>
          <h2 id="primera-vez-titulo" className="pv-title" ref={titleRef}>
            <span className="pv-mask"><span>Empieza con una clase</span></span>
            <span className="pv-mask"><span><em>pensada para ti.</em></span></span>
          </h2>
          <p className="pv-lead reveal reveal-delay-1">
            Tu clase de valoración es una primera sesión de Pilates Reformer, guiada de principio a fin,
            para conocerte y encontrar el plan que mejor encaja contigo.
          </p>

          <ol className="pv-steps" ref={stepsRef}>
            {pasos.map((paso, i) => (
              <li key={paso.titulo} className={`reveal reveal-delay-${i + 1}`}>
                <span className="pv-n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{paso.titulo}</h3>
                  <p>{paso.texto}</p>
                  {/* Línea de dato: el punteado se traza cuando la línea llega a su nodo */}
                  <p className="m-dato">
                    <span className="m-dato-label">{paso.etiqueta}</span>
                    <span className="m-dato-leader" aria-hidden="true" />
                    <span className="m-dato-value">{paso.dato}</span>
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="pv-cta reveal reveal-delay-3">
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

        {/* De la llegada al estudio a la salida, en bucle. En móvil va detrás: primero, cómo reservar */}
        <figure className="pv-photo" ref={photoRef}>
          <ClipVideo
            nombre="llegada"
            alt="Un grupo de alumnas llega a MOVE Pilates Boutique, en Pozuelo de Alarcón, para su clase de Pilates Reformer"
            alto={1920}
            enReposo
            pausado={pausado !== false}
          />
          {pausado !== null && (
            <button
              type="button"
              className="pv-pausa"
              onClick={() => setPausado((p) => !p)}
              aria-label={pausado ? "Reproducir vídeo" : "Pausar vídeo"}
            >
              {pausado ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
            </button>
          )}
        </figure>
      </div>
    </section>
  );
}
