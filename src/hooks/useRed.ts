import { useEffect, useMemo, useState } from "react";
import { indexar } from "@/lib/destino.ts";
import { guardar, leer } from "@/lib/memoria.ts";
import type { Red } from "@/lib/tipos.ts";

const CLAVE = "red-v1";
const REINTENTO = 5000;

/** La red guardada sale al instante; la nueva se descarga por detrás. */
export function useRed() {
  const [red, setRed] = useState<Red | null>(null);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    let vivo = true;
    let espera: ReturnType<typeof setTimeout>;
    async function cargar() {
      const guardada = leer<Red>(CLAVE);
      if (guardada) setRed(guardada);
      try {
        const r = await fetch("/api/red", { signal: AbortSignal.timeout(12000) });
        if (!r.ok) throw new Error(String(r.status));
        const nueva = (await r.json()) as Red;
        if (!vivo) return;
        setRed(nueva);
        setFallo(false);
        guardar(CLAVE, nueva);
      } catch {
        if (!vivo) return;
        setFallo(true);
        espera = setTimeout(cargar, REINTENTO);
      }
    }
    void cargar();
    return () => {
      vivo = false;
      clearTimeout(espera);
    };
  }, []);

  const indice = useMemo(() => (red ? indexar(red) : null), [red]);
  return { indice, fallo: fallo && !red };
}
