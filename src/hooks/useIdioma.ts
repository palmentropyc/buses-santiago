import { useEffect, useSyncExternalStore } from "react";
import { TEXTOS, type Idioma } from "@/lib/textos.ts";

const leer = (): Idioma => (navigator.language.toLowerCase().startsWith("gl") ? "gl" : "es");
const suscribir = (avisar: () => void) => {
  window.addEventListener("languagechange", avisar);
  return () => window.removeEventListener("languagechange", avisar);
};

/** El idioma es el del móvil: no hay nada que elegir. */
export function useIdioma() {
  const idioma = useSyncExternalStore<Idioma>(suscribir, leer, () => "es");
  useEffect(() => {
    document.documentElement.lang = idioma;
  }, [idioma]);
  return { idioma, t: TEXTOS[idioma] };
}
