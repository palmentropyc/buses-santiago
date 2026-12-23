import { useEffect } from "react";

const DURACION = 5 * 60_000;

/** Mantiene la pantalla encendida mientras se espera el autobús: 5 minutos desde el último toque. */
export function usePantallaEncendida() {
  useEffect(() => {
    if (!("wakeLock" in navigator)) return;
    let bloqueo: WakeLockSentinel | null = null;
    let fin: ReturnType<typeof setTimeout>;

    async function encender() {
      clearTimeout(fin);
      if (document.hidden) return;
      fin = setTimeout(() => void bloqueo?.release(), DURACION);
      if (bloqueo && !bloqueo.released) return;
      bloqueo = await navigator.wakeLock.request("screen").catch(() => null);
    }

    void encender();
    document.addEventListener("visibilitychange", encender);
    document.addEventListener("pointerdown", encender);
    return () => {
      clearTimeout(fin);
      document.removeEventListener("visibilitychange", encender);
      document.removeEventListener("pointerdown", encender);
      void bloqueo?.release();
    };
  }, []);
}
