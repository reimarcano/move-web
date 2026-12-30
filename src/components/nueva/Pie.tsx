import { Link } from "react-router-dom";
import { DIRECCION, TELEFONO } from "../../data/horario";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "../../data/instagram";
import { CookieSettingsButton } from "../CookieConsent";

const PAGINAS = [
  { name: "Clases", path: "/clases" },
  { name: "Tarifas", path: "/precios" },
  { name: "Nuestro Estudio", path: "/estudio" },
  { name: "Eventos", path: "/eventos" },
  { name: "Contacto", path: "/contacto" },
];
const LEGALES = [
  { name: "Aviso legal", path: "/aviso-legal" },
  { name: "Privacidad", path: "/privacidad" },
  { name: "Cookies", path: "/cookies" },
];

/* Pie compacto. El horario y el mapa están justo encima, en «Nos vemos en MOVE»: aquí no se repiten */
export default function Pie() {
  return (
    <footer className="pi" data-bloque="pie">
      <div className="nv-ancho pi-rejilla">
        <div>
          <Link to="/" aria-label="Ir a la página de inicio">
            <img src="/assets/move-logo-pozuelo-720.webp" alt="MOVE Pilates Boutique" width={720} height={232} loading="lazy" decoding="async" />
          </Link>
          <p className="pi-lema">I like the way you Move</p>
        </div>
        <nav aria-label="Navegación del pie de página">
          {PAGINAS.map((p) => (
            <Link key={p.path} to={p.path}>{p.name}</Link>
          ))}
        </nav>
        <address>
          <span>{DIRECCION.calle}</span>
          <span>{DIRECCION.localidad}</span>
          <a href={TELEFONO.href}>{TELEFONO.texto}</a>
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagram · @{INSTAGRAM_HANDLE}</a>
          <a href="https://tiktok.com/@movepilatesboutique" target="_blank" rel="noreferrer">TikTok · @movepilatesboutique</a>
        </address>
      </div>
      <div className="nv-ancho pi-legal">
        <p>&copy; {new Date().getFullYear()} MOVE Pilates Boutique. Todos los derechos reservados. Diseñado con intención.</p>
        <nav aria-label="Información legal">
          {LEGALES.map((p) => (
            <Link key={p.path} to={p.path}>{p.name}</Link>
          ))}
          <CookieSettingsButton className="pi-cookies" />
        </nav>
      </div>
    </footer>
  );
}
