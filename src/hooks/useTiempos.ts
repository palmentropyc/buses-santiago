import { useEffect, useState } from "react";
import type { Tiempos } from "@/lib/tipos.ts";

const CADA = 15_000;
const REINTENTO = 5_000;
/** Pasado esto, unos minutos de espera ya no son verdad y no se enseñan. */
const CADUCA = 60_000;

type Estado = { tiempos: Tiempos; fallo: boolean };
const VACIO: Estado = { tiempos: {}, fallo: false };

/** Tiempos de llegada de varias paradas, solo mientras la pantalla está a la vista. */
export function useTiempos(codigos: string[]): Estado {
  const clave = [...codigos].sort().join(",");
  const [estado, setEstado] = useState<Estado>(VACIO);

  useEffect(() => {
    if (!clave) return;
    let vivo = true;
    let recibido = 0;
    let turno = 0;
    let espera: ReturnType<typeof setTimeout>;

    async function pedir() {
      clearTimeout(espera);
      const mio = ++turno;
      let bien = false;
      try {
        const r = await fetch(`/api/tiempos?paradas=${clave}`, { signal: AbortSignal.timeout(10_000) });
        if (!r.ok) throw new Error(String(r.status));
        const tiempos = (await r.json()) as Tiempos;
        if (!vivo || mio !== turno) return;
        bien = true;
        recibido = Date.now();
        setEstado({ tiempos, fallo: false });
      } catch {
        if (!vivo || mio !== turno) return;
        if (Date.now() - recibido > CADUCA) setEstado({ tiempos: {}, fallo: true });
      }
      if (!document.hidden) espera = setTimeout(pedir, bien ? CADA : REINTENTO);
    }
    function visibilidad() {
      clearTimeout(espera);
      if (document.hidden) return;
      if (Date.now() - recibido > CADUCA) setEstado(VACIO);
      void pedir();
    }

    void pedir();
    document.addEventListener("visibilitychange", visibilidad);
    window.addEventListener("online", pedir);
    return () => {
      vivo = false;
      clearTimeout(espera);
      document.removeEventListener("visibilitychange", visibilidad);
      window.removeEventListener("online", pedir);
    };
  }, [clave]);

  return estado;
}
