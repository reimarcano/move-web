import { useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { VALORACION_WHATSAPP_URL } from "../../data/valoracion";
import { useScrollReveal } from "../../hooks/useScrollReveal";
import { useScrollSereno } from "../../hooks/useScrollSereno";
import BurbujaWhatsapp from "../BurbujaWhatsapp";
import Layout from "../Layout";
import Pie from "../Pie";
import { useReservaPropia } from "./useReservaPropia";

/* El marco de la nueva home. Las demás páginas siguen con el suyo (Layout), sin cambios.
   Diferencias: sin galería de Instagram y una sola reserva a la vista. El WhatsApp y el pie son los mismos. */
export default function LayoutNuevo() {
  const { pathname } = useLocation();
  return pathname === "/" ? <MarcoHome /> : <Layout />;
}

const IZQUIERDA = [
  { name: "Clases", path: "/clases" },
  { name: "Precios", path: "/precios" },
  { name: "Nuestro Estudio", path: "/estudio" },
];
const DERECHA = [
  { name: "Eventos", path: "/eventos" },
  { name: "Contacto", path: "/contacto" },
];

function Logo({ alto }: { alto: string }) {
  return (
    <Link to="/" className="flex items-center" aria-label="Ir a la página de inicio">
      <img src="/assets/logo-move.webp" alt="Logo de MOVE Pilates Boutique" width={461} height={108} className={`${alto} w-auto object-contain`} />
    </Link>
  );
}

function MarcoHome() {
  const [cabecera, setCabecera] = useState(true);
  const [menu, setMenu] = useState(false);
  const abrir = useRef<HTMLButtonElement>(null);
  const propia = useReservaPropia();
  useScrollReveal();
  useScrollSereno();

  /* La cabecera responde a una intención (12 px seguidos en un sentido), no a cada temblor del dedo */
  useEffect(() => {
    let giro = window.scrollY;
    let antes = window.scrollY;
    let bajando = false;
    const alBajar = () => {
      const y = window.scrollY;
      if (y === antes) return;
      if (y > antes !== bajando) {
        bajando = !bajando;
        giro = antes;
      }
      antes = y;
      if (y <= 100) setCabecera(true);
      else if (Math.abs(y - giro) > 12) setCabecera(!bajando);
    };
    const alRaton = (e: MouseEvent) => {
      if (e.clientY < 80) setCabecera(true);
    };
    window.addEventListener("scroll", alBajar, { passive: true });
    window.addEventListener("mousemove", alRaton);
    return () => {
      window.removeEventListener("scroll", alBajar);
      window.removeEventListener("mousemove", alRaton);
    };
  }, []);

  /* Al llegar desde otra página se empieza arriba; con un ancla (/#primera-vez), en su sitio */
  useEffect(() => {
    const destino = window.location.hash && document.getElementById(window.location.hash.slice(1));
    if (destino) destino.scrollIntoView({ behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  /* Con el menú abierto: Escape lo cierra, la página no se mueve detrás y al cerrar el foco vuelve a su botón */
  useEffect(() => {
    if (!menu) return;
    const alTeclear = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", alTeclear);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", alTeclear);
      abrir.current?.focus({ preventScroll: true });
    };
  }, [menu]);

  const reserva = (texto: string) => (
    <a href={VALORACION_WHATSAPP_URL} target="_blank" rel="noreferrer" className="btn-primary header-cta" data-bloque="cabecera">
      {texto}
    </a>
  );

  return (
    <div className={`min-h-screen flex flex-col font-sans text-casi-negro bg-crema-base${propia ? " cabecera-sin-reserva" : ""}`}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-marron-move focus:text-crema-move focus:rounded-sm focus:shadow-lg outline-none"
      >
        Saltar al contenido principal
      </a>

      <header
        className={`fixed top-0 w-full z-50 bg-crema-base border-b border-tostado transition-transform duration-[350ms] ease-in-out h-14 md:h-16 flex items-center ${
          cabecera || menu ? "translate-y-0" : "-translate-y-full"
        }`}
        onFocus={() => setCabecera(true)}
      >
        <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-12 w-full h-full">
          <div className="hidden md:grid grid-cols-[1fr_auto_1fr] gap-x-4 lg:gap-x-8 xl:gap-x-12 items-center h-full">
            <nav className="flex justify-end gap-4 lg:gap-8 whitespace-nowrap" aria-label="Navegación principal izquierda">
              {IZQUIERDA.map((l) => (
                <Link key={l.path} to={l.path} className="nav-link">{l.name}</Link>
              ))}
            </nav>
            <div className="flex justify-center"><Logo alto="h-6" /></div>
            <div className="flex items-center gap-6">
              <nav className="flex justify-start gap-4 lg:gap-8 whitespace-nowrap" aria-label="Navegación principal derecha">
                {DERECHA.map((l) => (
                  <Link key={l.path} to={l.path} className="nav-link">{l.name}</Link>
                ))}
              </nav>
              <span className="ml-auto hidden xl:inline-block">{reserva("Reserva tu valoración")}</span>
            </div>
          </div>

          <div className="flex md:hidden justify-between items-center h-full">
            <Logo alto="h-[21px]" />
            <div className="flex items-center gap-1">
              {reserva("Reserva tu clase")}
              <button ref={abrir} className="text-negro-move w-11 h-11 -mr-2.5 grid place-items-center" onClick={() => setMenu(true)} aria-expanded={menu} aria-controls="mobile-menu" aria-label="Abrir menú">
                <Menu size={24} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {menu && (
          <div id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menú" className="fixed inset-0 w-full h-[100dvh] bg-crema-base z-[60] flex flex-col items-center justify-center md:hidden animate-in fade-in duration-300">
            <button autoFocus className="absolute top-1.5 right-1.5 w-11 h-11 grid place-items-center text-negro-move" onClick={() => setMenu(false)} aria-label="Cerrar menú">
              <X size={28} aria-hidden="true" />
            </button>
            <nav className="flex flex-col items-center gap-4" aria-label="Navegación móvil">
              {[...IZQUIERDA, ...DERECHA].map((l) => (
                <Link key={l.path} to={l.path} className="nav-link nav-link-movil">{l.name}</Link>
              ))}
            </nav>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-grow pt-14 md:pt-16 shadow-none outline-none" tabIndex={-1}>
        <Outlet />
      </main>

      <BurbujaWhatsapp />
      <div className="pi" data-bloque="pie"><Pie /></div>
    </div>
  );
}
