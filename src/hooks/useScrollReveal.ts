import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export const useScrollReveal = () => {
  const location = useLocation();

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    /* En la home cada pieza espera a haber entrado un poco: si empieza en el mismo borde,
       cuando la miras ya ha terminado */
    const margen = location.pathname === '/' ? '-7%' : '-10px';

    const observer = new IntersectionObserver(
      (entries) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            ({ boundingClientRect: a }, { boundingClientRect: b }) =>
              a.top - b.top || a.left - b.left,
          )
          .forEach((entry, orden) => {
            const element = entry.target as HTMLElement;
            /* Turno dentro de lo que entra a la vez (lo usa la home, .inicio): lo que llega
               solo no espera a nadie */
            element.style.setProperty('--turno', String(Math.min(orden, 4)));
            element.classList.add('visible');
            observer.unobserve(element);
          });
      },
      {
        threshold: 0.01,
        rootMargin: `0px 0px ${margen} 0px`,
      },
    );

    const revealAll = () => {
      const elements = document.querySelectorAll<HTMLElement>('.reveal');

      elements.forEach((element) => {
        if (prefersReducedMotion) {
          element.classList.add('visible');
        } else {
          observer.observe(element);
        }
      });
    };

    const timeout = window.setTimeout(revealAll, 100);

    const mutationObserver = new MutationObserver(() => {
      revealAll();
    });

    const root = document.getElementById('root');

    if (root) {
      mutationObserver.observe(root, {
        childList: true,
        subtree: true,
      });
    }

    return () => {
      window.clearTimeout(timeout);
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, [location.pathname]);
};