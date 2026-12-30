import Portada from "../components/nueva/Portada";
import Diferencias from "../components/nueva/Diferencias";
import Valoracion from "../components/nueva/Valoracion";
import Resenas from "../components/nueva/Resenas";
import Tarifas from "../components/nueva/Tarifas";
import Preguntas from "../components/nueva/Preguntas";
import Ubicacion from "../components/nueva/Ubicacion";
import "../components/nueva/nueva.css";

/* PROPUESTA de nueva home, sin publicar. Solo se compila con VITE_HOME=nueva (ver App.tsx y Layout.tsx).
   Qué es → por qué es distinto → cómo se empieza → quién lo cuenta → cuánto cuesta → dudas → dónde. */
export default function HomeNueva() {
  return (
    <div className="w-full inicio nueva">
      <Portada />
      <Diferencias />
      <Valoracion />
      <Resenas />
      <Tarifas />
      <Preguntas />
      <Ubicacion />
    </div>
  );
}
