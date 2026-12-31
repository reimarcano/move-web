import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  /* La nueva home (src/variante.ts). En producción, solo con VITE_HOME=nueva. En las vistas previas
     de Vercel va encendida, para poder revisarla; VITE_HOME=actual la apaga. */
  const homeNueva = (env.VITE_HOME || (env.VERCEL_ENV === 'preview' ? 'nueva' : '')) === 'nueva';
  return {
    plugins: [react(), tailwindcss()],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
      // Lo que cambia en las demás páginas cuando se enciende la nueva home (Nuestro estudio: la filosofía)
      'import.meta.env.HOME_NUEVA': JSON.stringify(homeNueva),
    },
    resolve: {
      alias: [
        { find: '@', replacement: path.resolve(__dirname, '.') },
        ...(homeNueva
          ? [{ find: /^\.\/variante$/, replacement: path.resolve(__dirname, 'src/variante.nueva.ts') }]
          : []),
      ],
    },
    ssr: {
      // Su build ESM no se puede importar tal cual desde Node: va dentro del bundle de prerender
      noExternal: ['react-helmet-async', 'gsap', '@gsap/react'],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
