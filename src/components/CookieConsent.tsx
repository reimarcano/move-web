import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { origenVisita } from '../data/whatsapp';

type OptionalPreferences = { analytics: boolean; maps: boolean };
type StoredConsent = OptionalPreferences & { savedAt: number; version: 2 };
type CookieConsentContextValue = { analyticsAllowed: boolean; mapsAllowed: boolean; openPreferences: () => void };

const STORAGE_KEY = 'move-cookie-consent-v2';
const CONSENT_MAX_AGE = 1000 * 60 * 60 * 24 * 365;
const EMPTY_PREFERENCES: OptionalPreferences = { analytics: false, maps: false };
const ALL_PREFERENCES: OptionalPreferences = { analytics: true, maps: true };
const CookieConsentContext = createContext<CookieConsentContextValue | null>(null);

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

function readStoredConsent(): StoredConsent | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (!value) return null;
    const parsed = JSON.parse(value) as StoredConsent;
    const valid = parsed.version === 2 && typeof parsed.analytics === 'boolean' && typeof parsed.maps === 'boolean' && typeof parsed.savedAt === 'number' && Date.now() - parsed.savedAt < CONSENT_MAX_AGE;
    return valid ? parsed : null;
  } catch {
    return null;
  }
}

function removeAnalyticsCookies() {
  const expiry = 'expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  const domains = [window.location.hostname, `.${window.location.hostname}`];
  document.cookie.split(';').forEach((cookie) => {
    const name = cookie.trim().split('=')[0];
    if (name === '_ga' || name.startsWith('_ga_') || name.startsWith('_gcl_')) {
      document.cookie = `${name}=; ${expiry}`;
      domains.forEach((domain) => { document.cookie = `${name}=; ${expiry}; domain=${domain}`; });
    }
  });
}

const GTM_ID = 'GTM-MT2R26QQ';

/* Cualquier enlace que abra WhatsApp: wa.me, api.whatsapp.com o el esquema de la app */
const WHATSAPP_HREF = /^(https?:\/\/)?(wa\.me|api\.whatsapp\.com|(www\.)?whatsapp\.com\/send)|^whatsapp:/i;

function loadAnalytics() {
  if (document.getElementById('move-ga4')) return;
  window.dataLayer = window.dataLayer ?? [];
  window.gtag = function gtag() { window.dataLayer?.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', 'G-RWGZ9S0QMF');
  const script = document.createElement('script');
  script.id = 'move-ga4';
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=G-RWGZ9S0QMF';
  document.head.append(script);

  /* Google Tag Manager: mismo arranque que el fragmento oficial, sólo tras el consentimiento */
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const gtm = document.createElement('script');
  gtm.id = 'move-gtm';
  gtm.async = true;
  gtm.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  document.head.append(gtm);
}

export function CookieConsentProvider({ children }: { children: ReactNode }) {
  /* La elección guardada se lee tras montar: el HTML precompilado no la conoce y el
     primer render tiene que coincidir con él (mapa y banner llegan justo después) */
  const [consent, setConsent] = useState<StoredConsent | null>(null);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [draft, setDraft] = useState<OptionalPreferences>(EMPTY_PREFERENCES);
  const [ready, setReady] = useState(false);
  const analyticsAllowed = consent?.analytics === true;
  const mapsAllowed = consent?.maps === true;

  useEffect(() => {
    setConsent(readStoredConsent());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return; // hasta leer la elección guardada no se borra nada
    if (analyticsAllowed) { loadAnalytics(); return; }
    removeAnalyticsCookies();
    window.gtag?.('consent', 'update', { analytics_storage: 'denied' });
  }, [ready, analyticsAllowed]);

  useEffect(() => {
    if (!analyticsAllowed) return;
    const trackLead = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest('a');
      const href = link?.getAttribute('href') ?? '';
      /* Sección de la página desde la que se hace clic (hoy, en Clases y Precios) */
      const leadBlock = link?.closest<HTMLElement>('[data-bloque]')?.dataset.bloque;
      if (leadBlock && href === '/precios') {
        window.gtag?.('event', 'precios_click', { lead_source: window.location.pathname, lead_block: leadBlock });
      }
      const method = WHATSAPP_HREF.test(href) ? 'whatsapp' : href.startsWith('tel:') ? 'phone' : null;
      if (!method) return;
      const leadSource = window.location.pathname || '/';
      window.gtag?.('event', 'generate_lead', { method, lead_source: leadSource, lead_block: leadBlock, traffic_origin: origenVisita() });
      /* Evento para GTM: el activador «Evento personalizado = whatsapp_click» dispara la conversión */
      if (method === 'whatsapp') {
        window.dataLayer?.push({
          event: 'whatsapp_click',
          whatsapp_url: href,
          cta_text: (link?.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 100),
          lead_source: leadSource,
          lead_block: leadBlock,
          traffic_origin: origenVisita(),
        });
      }
    };
    document.addEventListener('click', trackLead);
    return () => document.removeEventListener('click', trackLead);
  }, [analyticsAllowed]);

  const saveConsent = useCallback((preferences: OptionalPreferences) => {
    const nextConsent: StoredConsent = { ...preferences, savedAt: Date.now(), version: 2 };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextConsent));
    setConsent(nextConsent);
    setPreferencesOpen(false);
  }, []);

  const openPreferences = useCallback(() => {
    setDraft(consent ? { analytics: consent.analytics, maps: consent.maps } : EMPTY_PREFERENCES);
    setPreferencesOpen(true);
  }, [consent]);

  const value = useMemo(() => ({ analyticsAllowed, mapsAllowed, openPreferences }), [analyticsAllowed, mapsAllowed, openPreferences]);

  return (
    <CookieConsentContext.Provider value={value}>
      {children}
      {ready && !consent && !preferencesOpen && (
        <aside aria-label="Preferencias de cookies" className="fixed bottom-2 left-2 right-2 z-[10001] mx-auto max-w-[760px] rounded-[11px] border border-[#D8D0BF]/90 bg-[#F6F3EC]/95 px-3 py-2.5 text-center shadow-[0_12px_30px_rgba(73,53,35,0.12)] backdrop-blur-md sm:bottom-3 sm:max-w-[780px] sm:rounded-[14px] sm:px-5 sm:py-3">
          <p className="mx-auto mb-2 text-label leading-[1.4] text-[#5E5146] sm:hidden">Usamos cookies necesarias y, con tu permiso, para mejorar tu experiencia y mostrarte nuestra ubicación. <a href="/cookies" className="text-[#7F7763] underline underline-offset-2">Política</a></p>
          <p className="mx-auto mb-2 hidden max-w-[700px] text-label leading-[1.5] text-[#5E5146] sm:block">Utilizamos cookies necesarias para que la web funcione y, si lo autorizas, para mejorar nuestros servicios, analizar el uso de la web y mostrarte nuestra ubicación con Google Maps. Consulta nuestra <a href="/cookies" className="text-[#7F7763] underline underline-offset-2">Política de cookies</a>.</p>
          <div className="grid grid-cols-3 gap-1.5 sm:mx-auto sm:flex sm:w-fit sm:items-center sm:gap-x-2">
            <button type="button" onClick={() => saveConsent(EMPTY_PREFERENCES)} className="btn-outline w-full !px-1.5 !py-2 text-micro sm:w-auto sm:!px-3">RECHAZAR</button>
            <button type="button" onClick={openPreferences} className="btn-outline w-full border-transparent !px-1.5 !py-2 text-micro sm:w-auto sm:!px-3">PERSONALIZAR</button>
            <button type="button" onClick={() => saveConsent(ALL_PREFERENCES)} className="btn-primary w-full !px-1.5 !py-2 text-micro sm:w-auto sm:!px-3">ACEPTAR</button>
          </div>
        </aside>
      )}
      {preferencesOpen && (
        <div className="fixed inset-0 z-[10002] flex items-end bg-[#493523]/30 p-4 backdrop-blur-[2px] sm:items-center sm:justify-center" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby="cookie-settings-title" className="w-full max-w-[520px] rounded-[10px] bg-[#F6F3EC] p-6 shadow-[0_20px_60px_rgba(73,53,35,0.28)] md:p-8">
            <p className="m-eyebrow mb-3">Preferencias</p>
            <h2 id="cookie-settings-title" className="mb-4 text-h3">Elige cómo quieres <span className="italic">navegar.</span></h2>
            <div className="space-y-4 border-y border-[#D8D0BF] py-5">
              <div><p className="mb-1 text-body font-medium text-[#493523]">Necesarias</p><p className="mb-0 text-small text-[#5E5146]">Guardan tu elección de privacidad. Siempre activas.</p></div>
              <label className="flex cursor-pointer items-start gap-3 rounded-[6px] p-2 transition-colors hover:bg-[#EAE2D3]">
                <input type="checkbox" checked={draft.analytics} onChange={(event) => setDraft((current) => ({ ...current, analytics: event.target.checked }))} className="mt-1 h-4 w-4 accent-[#493523]" />
                <span><span className="block text-body font-medium text-[#493523]">Analítica</span><span className="block text-small text-[#5E5146]">Google Analytics y Google Tag Manager nos ayudan a conocer el uso agregado de la web y a medir qué anuncios acaban en un contacto por WhatsApp.</span></span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-[6px] p-2 transition-colors hover:bg-[#EAE2D3]">
                <input type="checkbox" checked={draft.maps} onChange={(event) => setDraft((current) => ({ ...current, maps: event.target.checked }))} className="mt-1 h-4 w-4 accent-[#493523]" />
                <span><span className="block text-body font-medium text-[#493523]">Mapa de Google</span><span className="block text-small text-[#5E5146]">Permite mostrar la ubicación integrada en la página de Contacto.</span></span>
              </label>
            </div>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={() => saveConsent(EMPTY_PREFERENCES)} className="btn-outline w-full sm:w-auto">SÓLO NECESARIAS</button>
              <button type="button" onClick={() => saveConsent(draft)} className="btn-primary w-full sm:ml-auto sm:w-auto">GUARDAR SELECCIÓN</button>
            </div>
          </section>
        </div>
      )}
    </CookieConsentContext.Provider>
  );
}

export function useCookieConsent() {
  const context = useContext(CookieConsentContext);
  if (!context) throw new Error('useCookieConsent must be used inside CookieConsentProvider');
  return context;
}

export function CookieSettingsButton({ className = '' }: { className?: string }) {
  const { openPreferences } = useCookieConsent();
  return <button type="button" onClick={openPreferences} className={className}>Configurar cookies</button>;
}
