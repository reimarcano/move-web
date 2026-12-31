import { useState, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Menu, X, Instagram, MessageCircle } from 'lucide-react';
import InstagramFeed from './InstagramFeed';
import Pie from './Pie';
import { useScrollSereno } from '../hooks/useScrollSereno';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { MENSAJES, whatsappUrl } from '../data/whatsapp';
import { VALORACION_WHATSAPP_URL } from '../data/valoracion';

const WHATSAPP_GENERAL = whatsappUrl(MENSAJES.general);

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
    window.scrollTo({ top: 0, behavior: 'instant' });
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

      {/* WhatsApp Bubble */}
      <div className="fixed bottom-5 right-5 md:bottom-7 md:right-7 z-[9999] group">
        {/* Tooltip */}
        <div className="absolute right-full mr-4 top-1/2 -translate-y-1/2 bg-negro-move text-crema-move text-label px-3 py-1.5 rounded-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none hidden md:block font-sans">
          ¿Hablamos?
        </div>
        
        <a 
          href={WHATSAPP_GENERAL} 
          target="_blank" 
          rel="noreferrer"
          className="whatsapp-bubble w-[52px] h-[52px] md:w-[56px] md:h-[56px] bg-marron-move rounded-full flex items-center justify-center text-crema-move shadow-[0_4px_16px_rgba(73, 53, 35, 0.30)] hover:bg-hover-move hover:scale-108 transition-all duration-200 ease-in-out"
          aria-label="Contactar por WhatsApp"
        >
          <svg 
            viewBox="0 0 24 24" 
            width="28" 
            height="28" 
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
          </svg>
        </a>
      </div>

      {/* Galería de Instagram */}
      {INSTAGRAM_FEED_PATHS.includes(pathname) && <InstagramFeed />}

      <Pie />
    </div>
  );
}

