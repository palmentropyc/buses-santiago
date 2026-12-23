import { useCallback, useEffect, useState } from "react";
import type { Idioma } from "@/lib/textos.ts";

export function useVoz(idioma: Idioma) {
  const [hablando, setHablando] = useState(false);

  const callar = useCallback(() => {
    window.speechSynthesis?.cancel();
    setHablando(false);
  }, []);

  const hablar = useCallback(
    (texto: string) => {
      const sintesis = window.speechSynthesis;
      if (!sintesis) return;
      sintesis.cancel();
      const frase = new SpeechSynthesisUtterance(texto);
      const voces = sintesis.getVoices();
      // Casi ningún iPhone trae voz gallega: la castellana lee bien los nombres.
      const voz =
        (idioma === "gl" && voces.find((v) => v.lang.startsWith("gl"))) ||
        voces.find((v) => v.lang.replace("_", "-") === "es-ES");
      if (voz) frase.voice = voz;
      frase.lang = voz ? voz.lang : "es-ES";
      frase.rate = 0.9;
      frase.onend = frase.onerror = () => setHablando(false);
      setHablando(true);
      sintesis.speak(frase);
    },
    [idioma],
  );

  useEffect(() => {
    const alOcultar = () => document.hidden && callar();
    document.addEventListener("visibilitychange", alOcultar);
    return () => {
      document.removeEventListener("visibilitychange", alOcultar);
      window.speechSynthesis?.cancel();
    };
  }, [callar]);

  return { hablando, hablar, callar };
}
