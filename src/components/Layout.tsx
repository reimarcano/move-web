import { useState, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Menu, X, Instagram, MessageCircle } from 'lucide-react';
import InstagramFeed from './InstagramFeed';
import BurbujaWhatsapp from './BurbujaWhatsapp';
import Pie from './Pie';
import { useScrollSereno } from '../hooks/useScrollSereno';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { VALORACION_WHATSAPP_URL } from '../data/valoracion';

// Páginas clave donde se muestra la galería de Instagram antes del footer
// (Precios la lleva dentro, como una carta más; Nuestro estudio, en GaleriaBarrido)
const INSTAGRAM_FEED_PATHS = ['/'];

export default function Layout() {
  const [isVisible, setIsVisible] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const pathname = location.pathname.replace(/\/+$/, '') || '/';

  /* Entradas al hacer scroll. Va aquí, dentro del Suspense de las rutas, y no en App:
     así no toca el HTML precompilado hasta que React lo ha hidratado (lo que está
     dentro de un Suspense se hidrata en una segunda pasada). */
  useScrollReveal();

  // Scroll sereno en toda la web: cada gesto de rueda avanza algo menos y llega con inercia
  useScrollSereno();

  useEffect(() => {
    // Fuera del estado de React: guardarlo ahí volvía a pintar menú y pie en cada paso del scroll
    // La cabecera responde a una intención (12 px seguidos en un sentido), no a cada temblor del dedo
    const INTENCION = 12;
    let giro = window.scrollY; // donde cambió de sentido por última vez
    let lastScrollY = window.scrollY;
    let bajando = false;
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY === lastScrollY) return;

      if (currentScrollY > lastScrollY !== bajando) {
        bajando = !bajando;
        giro = lastScrollY;
      }
      lastScrollY = currentScrollY;

      if (currentScrollY <= 100) setIsVisible(true);
      else if (Math.abs(currentScrollY - giro) > INTENCION) setIsVisible(!bajando);
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (e.clientY < 80) {
        setIsVisible(true);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('mousemove', handleMouseMove);
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    // Al instante: con el scroll suave de la web, la página nueva aparecía por el final y subía sola
    // Con un ancla (/precios#privadas), a su apartado
    const destino = window.location.hash && document.getElementById(window.location.hash.slice(1));
    if (destino) destino.scrollIntoView({ behavior: 'instant' });
    else window.scrollTo({ top: 0, behavior: 'instant' });
    setIsVisible(true);
  }, [location.pathname]);

  const navLinks = [
    { name: 'Clases', path: '/clases' },
    { name: 'Precios', path: '/precios' },
    { name: 'Nuestro Estudio', path: '/estudio' },
    { name: 'Eventos', path: '/eventos' },
    { name: 'Contacto', path: '/contacto' },
  ];

  const leftLinks = navLinks.slice(0, 3);
  const rightLinks = navLinks.slice(3);

  return (
    <div className="min-h-screen flex flex-col font-sans text-casi-negro bg-crema-base">
      {/* Skip Link */}
      <a 
        href="#main-content" 
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-marron-move focus:text-crema-move focus:rounded-sm focus:shadow-lg outline-none"
      >
        Saltar al contenido principal
      </a>

      {/* Navbar */}
      <header
        className={`fixed top-0 w-full z-50 bg-crema-base border-b border-tostado transition-transform duration-[350ms] ease-in-out h-14 md:h-16 flex items-center ${
          isVisible || mobileMenuOpen ? 'translate-y-0' : '-translate-y-full'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 md:px-12 w-full h-full">
          {/* Desktop Nav */}
          <div className="hidden md:grid grid-cols-3 xl:grid-cols-[1fr_auto_1fr] xl:gap-x-12 items-center h-full">
            {/* Left Column */}
            <nav className="flex justify-end gap-8" aria-label="Navegación principal izquierda">
              {leftLinks.map((link) => (
                <Link
                  key={link.name}
                  to={link.path}
                  className={`nav-link ${pathname === link.path ? 'active' : ''}`}
                  aria-current={pathname === link.path ? 'page' : undefined}
                >
                  {link.name}
                </Link>
              ))}
            </nav>

            {/* Center Column - Logo */}
            <div className="flex justify-center">
              <Link to="/" className="flex items-center" aria-label="Ir a la página de inicio">
                <img 
                  src="/assets/logo-move.webp" 
                  alt="Logo de MOVE Pilates Boutique" 
                  width={461}
                  height={108}
                  className="h-6 w-auto object-contain"
                  referrerPolicy="no-referrer"
                />
              </Link>
            </div>

            {/* Right Column */}
            <div className="flex items-center gap-6">
              <nav className="flex justify-start gap-8 whitespace-nowrap" aria-label="Navegación principal derecha">
                {rightLinks.map((link) => (
                  <Link
                    key={link.name}
                    to={link.path}
                    className={`nav-link ${pathname === link.path ? 'active' : ''}`}
                    aria-current={pathname === link.path ? 'page' : undefined}
                  >
                    {link.name}
                  </Link>
                ))}
              </nav>
              <a
                href={VALORACION_WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                className="btn-primary header-cta ml-auto !hidden xl:!inline-block"
                aria-label="Reserva tu clase de prueba por WhatsApp"
              >
                Reserva tu clase
              </a>
            </div>
          </div>

          {/* Mobile Header Content */}
          <div className="flex md:hidden justify-between items-center h-full">
            <Link to="/" className="flex items-center" aria-label="Ir a la página de inicio">
              <img 
                src="/assets/logo-move.webp" 
                alt="Logo de MOVE Pilates Boutique" 
                width={461}
                height={108}
                className="h-[21px] w-auto object-contain"
                referrerPolicy="no-referrer"
              />
            </Link>

            <div className="flex items-center gap-4">
              <a
                href={VALORACION_WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                className="btn-primary header-cta"
                aria-label="Reserva tu clase de prueba por WhatsApp"
              >
                Reserva tu clase
              </a>
              <button
                className="text-negro-move"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-menu"
                aria-label={mobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
              >
                {mobileMenuOpen ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Nav Overlay */}
        {mobileMenuOpen && (
          <div 
            id="mobile-menu"
            className="fixed inset-0 top-0 left-0 w-full h-screen bg-crema-base z-[60] flex flex-col items-center justify-center md:hidden animate-in fade-in duration-300"
          >
            <button
              className="absolute top-4 right-6 text-negro-move"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Cerrar menú"
            >
              <X size={28} aria-hidden="true" />
            </button>
            <nav className="flex flex-col items-center gap-4" aria-label="Navegación móvil">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  to={link.path}
                  className="nav-link nav-link-movil"
                  aria-current={pathname === link.path ? 'page' : undefined}
                >
                  {link.name}
                </Link>
              ))}
            </nav>
          </div>
        )}
      </header>

      {/* Main Content with padding-top to account for fixed header */}
      <main id="main-content" className="flex-grow pt-14 md:pt-16 shadow-none outline-none" tabIndex={-1}>
        <Outlet />
      </main>

      <BurbujaWhatsapp />

      {/* Galería de Instagram */}
      {INSTAGRAM_FEED_PATHS.includes(pathname) && <InstagramFeed />}

      <Pie />
    </div>
  );
}

