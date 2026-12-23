"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useIdioma } from "@/hooks/useIdioma.ts";
import { usePantallaEncendida } from "@/hooks/usePantallaEncendida.ts";
import { useRed } from "@/hooks/useRed.ts";
import { useTiempos } from "@/hooks/useTiempos.ts";
import { useUbicacion } from "@/hooks/useUbicacion.ts";
import { useVoz } from "@/hooks/useVoz.ts";
import { distancia, elegirParada, masCercanas, RADIO_MAXIMO } from "@/lib/cerca.ts";
import { guardar, leer } from "@/lib/memoria.ts";
import type { Posicion } from "@/lib/tipos.ts";
import { Aviso } from "./Aviso.tsx";
import { VistaLinea } from "./VistaLinea.tsx";
import { VistaLista } from "./VistaLista.tsx";
import { VistaParada, type ParadaVista } from "./VistaParada.tsx";

const PRAZA_DE_GALICIA: Posicion = { lat: 42.87597, lon: -8.54391 };
const CUANTAS = 6;
/** Una parada elegida a mano se respeta media hora; al volver después, manda otra vez la cercanía. */
const DURA_ELECCION = 30 * 60_000;
const RECARGAR_TRAS = 60 * 60_000;
const ULTIMAS = "ultimas-paradas";

type Vista = { tipo: "parada" } | { tipo: "lista" } | { tipo: "linea"; linea: string };
const PARADA: Vista = { tipo: "parada" };

const sinCambios = () => () => {};
const paradaEnUrl = () => new URLSearchParams(location.search).get("parada") ?? "";

export function Aplicacion() {
  const { idioma, t } = useIdioma();
  const { indice: ix, fallo: sinRed } = useRed();
  const fija = useSyncExternalStore(sinCambios, paradaEnUrl, () => null);
  const { ubicacion, buscar } = useUbicacion(fija === "");
  const { hablando, hablar, callar } = useVoz(idioma);
  usePantallaEncendida();

  const [vista, setVista] = useState<Vista>(PARADA);
  const [eleccion, setEleccion] = useState<{ codigo: string; hora: number } | null>(null);
  const elegida = eleccion?.codigo ?? (fija || undefined);

  const abrir = useCallback((v: Vista) => {
    callar();
    history.pushState({ vista: v }, "");
    setVista(v);
    window.scrollTo(0, 0);
  }, [callar]);
  const volver = useCallback(() => history.back(), []);

  useEffect(() => {
    let oculta = 0;
    const alVolver = (e: PopStateEvent) => {
      setVista((e.state?.vista as Vista | undefined) ?? PARADA);
      window.scrollTo(0, 0);
    };
    const alCambiarVisibilidad = () => {
      if (document.hidden) {
        oculta = Date.now();
        return;
      }
      if (Date.now() - oculta > RECARGAR_TRAS && navigator.onLine) location.reload();
      setEleccion((e) => (e && Date.now() - e.hora > DURA_ELECCION ? null : e));
    };
    window.addEventListener("popstate", alVolver);
    document.addEventListener("visibilitychange", alCambiarVisibilidad);
    return () => {
      window.removeEventListener("popstate", alVolver);
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
    };
  }, []);

  const aqui = ubicacion.estado === "ok" ? ubicacion.posicion : null;
  const cercanas = useMemo(
    () => (ix && aqui ? masCercanas(ix.red.paradas, aqui, CUANTAS) : []),
    [ix, aqui],
  );
  const hayCerca = cercanas.length > 0 && cercanas[0].metros <= RADIO_MAXIMO;

  /** Lo que sale en "Otra parada": las cercanas o, sin ubicación, las últimas usadas y las del centro. */
  const opciones = useMemo<ParadaVista[]>(() => {
    if (!ix) return [];
    if (hayCerca) return cercanas;
    const ultimas = (leer<string[]>(ULTIMAS) ?? []).flatMap((c) => ix.paradas.get(c) ?? []);
    const centro = masCercanas(ix.red.paradas, PRAZA_DE_GALICIA, 8).map((p) => ix.paradas.get(p.codigo)!);
    return [...new Set([...ultimas, ...centro])].slice(0, CUANTAS);
  }, [ix, hayCerca, cercanas]);

  const pedidas = useMemo(() => {
    const codigos = hayCerca || vista.tipo === "lista" ? opciones.map((p) => p.codigo) : [];
    return elegida && ix?.paradas.has(elegida) ? [...new Set([...codigos, elegida])] : codigos;
  }, [hayCerca, vista.tipo, opciones, elegida, ix]);
  const { tiempos, fallo } = useTiempos(pedidas);

  const automatica = useRef<string>(undefined);
  const parada = useMemo<ParadaVista | undefined>(() => {
    if (elegida && ix) {
      const p = ix.paradas.get(elegida);
      const metros = p && aqui ? distancia(aqui, p) : undefined;
      if (p) return { ...p, metros: metros !== undefined && metros <= RADIO_MAXIMO ? metros : undefined };
    }
    // Hasta tener los tiempos no se elige: si no, saldría una parada y cambiaría al segundo.
    if (!hayCerca || (!fallo && !(cercanas[0].codigo in tiempos))) return undefined;
    // eslint-disable-next-line react-hooks/refs -- memoria de la última elegida, para no bailar con el GPS
    return elegirParada(cercanas, tiempos, automatica.current);
  }, [elegida, ix, aqui, hayCerca, cercanas, tiempos, fallo]);

  const codigo = parada?.codigo;
  useEffect(() => {
    if (!codigo) return;
    automatica.current = codigo;
    guardar(ULTIMAS, [codigo, ...(leer<string[]>(ULTIMAS) ?? []).filter((c) => c !== codigo)].slice(0, 3));
  }, [codigo]);

  const elegir = (c: string) => {
    setEleccion(hayCerca && c === cercanas[0].codigo ? null : { codigo: c, hora: Date.now() });
    automatica.current = c;
    volver();
  };

  function contenido() {
    if (!ix) return sinRed ? <Aviso titulo={t.sinConexion} detalle={t.sinConexionDetalle} /> : <Aviso titulo={t.buscando} />;

    if (vista.tipo === "lista") {
      return (
        <VistaLista
          ix={ix} t={t} titulo={hayCerca ? t.paradasCerca : t.paradasCentro}
          paradas={opciones} tiempos={tiempos} actual={codigo} alElegir={elegir} alVolver={volver}
        />
      );
    }
    const linea = vista.tipo === "linea" ? ix.lineas.get(vista.linea) : undefined;
    if (linea && parada) {
      const minutos = tiempos[parada.codigo]?.find((l) => l.linea === linea.codigo)?.minutos;
      return <VistaLinea ix={ix} t={t} parada={parada.codigo} linea={linea} minutos={minutos} alVolver={volver} />;
    }
    if (parada) {
      return (
        <VistaParada
          ix={ix} t={t} parada={parada} llegadas={tiempos[parada.codigo]} fallo={fallo}
          hablando={hablando} alHablar={hablar} alCallar={callar}
          alAbrirLinea={(l) => abrir({ tipo: "linea", linea: l })} alPedirOtra={() => abrir({ tipo: "lista" })}
        />
      );
    }

    const elegirAMano = (
      <button type="button" className="boton claro" onClick={() => abrir({ tipo: "lista" })}>{t.elegirParada}</button>
    );
    const otraVez = <button type="button" className="boton" onClick={buscar}>{t.probarOtraVez}</button>;
    switch (ubicacion.estado) {
      case "bienvenida":
        return (
          <Aviso titulo={t.bienvenida} detalle={t.bienvenidaDetalle} ayuda={t.ayuda}>
            <button type="button" className="boton" onClick={buscar}>{t.verMiParada}</button>
          </Aviso>
        );
      case "denegada":
        return <Aviso titulo={t.denegada} detalle={t.denegadaDetalle} ayuda={t.ayuda}>{otraVez}{elegirAMano}</Aviso>;
      case "fallo":
        return <Aviso titulo={t.sinPosicion} detalle={t.sinPosicionDetalle} ayuda={t.ayuda}>{otraVez}{elegirAMano}</Aviso>;
      case "ok":
        if (!hayCerca) return <Aviso titulo={t.lejos} detalle={t.lejosDetalle} ayuda={t.ayuda}>{elegirAMano}</Aviso>;
    }
    return <Aviso titulo={t.buscando} />;
  }

  return <div className="app"><div className="pantalla">{contenido()}</div></div>;
}
