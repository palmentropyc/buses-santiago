import { useCallback, useEffect, useRef, useState } from "react";
import { decir } from "@/lib/altavoz.ts";
import { leer } from "@/lib/memoria.ts";
import type { Idioma } from "@/lib/textos.ts";
import { CLAVE_VOZ } from "@/lib/voz.ts";

function decirConElMovil(texto: string, idioma: Idioma, alAcabar: () => void) {
  const sintesis = window.speechSynthesis;
  if (!sintesis) return alAcabar();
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
  frase.onend = frase.onerror = alAcabar;
  sintesis.speak(frase);
}

/** Voz natural si hay clave puesta en Ayuda; si no la hay, o falla, la del móvil. */
export function useVoz(idioma: Idioma) {
  const [hablando, setHablando] = useState(false);
  const enCurso = useRef<AbortController>(undefined);

  const callar = useCallback(() => {
    enCurso.current?.abort();
    window.speechSynthesis?.cancel();
    setHablando(false);
  }, []);

  const hablar = useCallback(
    (texto: string) => {
      callar();
      const turno = new AbortController();
      enCurso.current = turno;
      const acabar = () => {
        if (!turno.signal.aborted) setHablando(false);
      };
      setHablando(true);
      const clave = leer<string>(CLAVE_VOZ);
      if (!clave) return decirConElMovil(texto, idioma, acabar);
      // Una frase vacía dentro del toque: si no, el iPhone no dejaría hablar a su voz más tarde.
      window.speechSynthesis?.speak(new SpeechSynthesisUtterance(""));
      decir(clave, texto, idioma, turno.signal).then(acabar, () => {
        if (!turno.signal.aborted) decirConElMovil(texto, idioma, acabar);
      });
    },
    [idioma, callar],
  );

  useEffect(() => {
    const alOcultar = () => document.hidden && callar();
    document.addEventListener("visibilitychange", alOcultar);
    return () => {
      document.removeEventListener("visibilitychange", alOcultar);
      enCurso.current?.abort();
      window.speechSynthesis?.cancel();
    };
  }, [callar]);

  return { hablando, hablar, callar };
}
