import { useCallback, useEffect, useRef, useState } from "react";
import { guardar, leer } from "@/lib/memoria.ts";
import type { Posicion } from "@/lib/tipos.ts";

export type Ubicacion =
  | { estado: "inicial" | "bienvenida" | "buscando" | "denegada" | "fallo" }
  | { estado: "ok"; posicion: Posicion };

const CLAVE = "ubicacion-aceptada";
/** La primera lectura del GPS suele ser mala; se espera un poco a una mejor. */
const PRECISION_BUENA = 100;
const ESPERA_PRECISION = 5000;
const PRECISION_MINIMA = 1500;
/** Tras este tiempo fuera, la posición anterior ya no vale. */
const CADUCA = 60_000;

export function useUbicacion(activa: boolean) {
  const [ubicacion, setUbicacion] = useState<Ubicacion>({ estado: "inicial" });
  const parar = useRef<() => void>(() => {});

  const buscar = useCallback(() => {
    parar.current();
    if (!("geolocation" in navigator)) {
      setUbicacion({ estado: "fallo" });
      return;
    }
    setUbicacion((u) => (u.estado === "ok" ? u : { estado: "buscando" }));
    let mejor: GeolocationPosition | null = null;
    let lista = false;
    const usar = (p: GeolocationPosition) => {
      lista = true;
      setUbicacion({ estado: "ok", posicion: { lat: p.coords.latitude, lon: p.coords.longitude } });
    };
    const plazo = setTimeout(() => {
      if (lista) return;
      if (mejor && mejor.coords.accuracy <= PRECISION_MINIMA) usar(mejor);
      else if (mejor) setUbicacion({ estado: "fallo" });
    }, ESPERA_PRECISION);
    const id = navigator.geolocation.watchPosition(
      (p) => {
        guardar(CLAVE, true);
        if (!mejor || p.coords.accuracy <= mejor.coords.accuracy) mejor = p;
        if (p.coords.accuracy <= PRECISION_BUENA || (lista && p.coords.accuracy <= PRECISION_MINIMA)) usar(p);
      },
      (e) => {
        if (e.code === e.PERMISSION_DENIED) {
          guardar(CLAVE, false);
          setUbicacion({ estado: "denegada" });
        } else if (!lista) {
          setUbicacion({ estado: "fallo" });
        }
      },
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 15_000 },
    );
    parar.current = () => {
      clearTimeout(plazo);
      navigator.geolocation.clearWatch(id);
    };
  }, []);

  useEffect(() => {
    if (!activa) return;
    let oculta = 0;
    async function empezar() {
      const permiso = await navigator.permissions?.query({ name: "geolocation" }).catch(() => null);
      if (leer<boolean>(CLAVE) || permiso?.state === "granted") buscar();
      else setUbicacion({ estado: permiso?.state === "denied" ? "denegada" : "bienvenida" });
    }
    function visibilidad() {
      if (document.hidden) {
        oculta = Date.now();
        parar.current();
      } else if (leer<boolean>(CLAVE)) {
        if (Date.now() - oculta > CADUCA) setUbicacion({ estado: "buscando" });
        buscar();
      }
    }
    void empezar();
    document.addEventListener("visibilitychange", visibilidad);
    return () => {
      document.removeEventListener("visibilitychange", visibilidad);
      parar.current();
    };
  }, [activa, buscar]);

  return { ubicacion, buscar };
}
