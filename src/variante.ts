/* Qué home se compila. Esta es la de siempre; con VITE_HOME=nueva, vite.config.ts la cambia por
   variante.nueva.ts. Así ninguna de las dos arrastra el código ni los estilos de la otra. */
export { default as Home } from './pages/Home';
export { default as Marco } from './components/Layout';
export { default as Carga } from './components/SpringLoader';
