import { INSTAGRAM_HANDLE, INSTAGRAM_URL, instagramPosts } from "../data/instagram";
import FilaFotos from "./FilaFotos";

/* Galería "Sigue el movimiento" antes del footer: la fila de fotos, y cada una abre Instagram. */
export default function InstagramFeed() {
  return (
    <section className="ig-feed" aria-labelledby="ig-feed-title">
      <div className="ig-head">
        <div>
          <span className="m-eyebrow">Instagram</span>
          <h2 id="ig-feed-title" className="m-title">
            Sigue el <em>movimiento.</em>
          </h2>
        </div>
        <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="ig-follow">
          @{INSTAGRAM_HANDLE}
        </a>
      </div>

      <FilaFotos fotos={instagramPosts}>
        {({ src, alt, foco = 50 }, _, copia) => (
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noreferrer"
            className="ig-tile"
            draggable={false}
            tabIndex={copia ? -1 : undefined}
            aria-label={`${alt} — ver en Instagram`}
          >
            <img
              src={src}
              alt={copia ? "" : alt}
              loading="lazy"
              decoding="async"
              draggable={false}
              style={{ objectPosition: `${foco}% 50%` }}
            />
          </a>
        )}
      </FilaFotos>
    </section>
  );
}
