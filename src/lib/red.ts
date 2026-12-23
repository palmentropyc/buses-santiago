import { textoLegible } from "./color.ts";
import { normalizarSegmento, partirNombre } from "./nombres.ts";
import type { Parada, Red, Trayecto } from "./tipos.ts";

export const URL_RED = "https://bus.stela.gal/wp-content/uploads/timebus-web/red/red.json";

type RedOficial = {
  version: number;
  generada: number;
  lineas: {
    codigo: string;
    codigoPublico: string;
    colorFondo: string;
    trayectos: { nombre: string; paradas: { codigo: string }[] }[];
  }[];
  paradas: Record<string, { nombre: string; posicion: [number, number] }>;
};

const HEX = /^#[0-9a-f]{6}$/i;

/** Reduce la red oficial (780 KB) a lo que necesita la pantalla. */
export function compactarRed(oficial: RedOficial): Red {
  if (oficial.version !== 1 || !Array.isArray(oficial.lineas) || !oficial.lineas.length) {
    throw new Error("Red de STELA con un formato desconocido");
  }
  const paradas: Parada[] = Object.entries(oficial.paradas)
    .filter(([, p]) => p.posicion?.[0] && p.posicion?.[1])
    .map(([codigo, p]) => ({ codigo, ...partirNombre(p.nombre), lon: p.posicion[0], lat: p.posicion[1] }));

  const trayectos: Trayecto[] = oficial.lineas.flatMap((l) =>
    l.trayectos
      .filter((t) => t.paradas.length > 1)
      .map((t) => {
        const codigos = t.paradas.map((p) => p.codigo);
        const segmentos = t.nombre.split(" - ").map(normalizarSegmento);
        // El trayecto "Vilares Tanatorio - Lamas - Susana" va en realidad de Susana al tanatorio.
        const invertido = /^Vilares Tanatorio\b/i.test(t.nombre);
        if (invertido) segmentos.reverse();
        return {
          linea: l.codigo,
          destino: segmentos[segmentos.length - 1],
          segmentos,
          circular: codigos[0] === codigos[codigos.length - 1],
          nocturno: /nocturn/i.test(t.nombre),
          paradas: codigos,
        };
      }),
  );

  return {
    generada: oficial.generada,
    paradas,
    lineas: oficial.lineas.map((l) => {
      const fondo = HEX.test(l.colorFondo) ? l.colorFondo.toLowerCase() : "#000000";
      // El rótulo del autobús lleva "3", no "L3"; las circulares sí llevan la C.
      return { codigo: l.codigo, numero: l.codigoPublico.replace(/^L/, ""), fondo, texto: textoLegible(fondo) };
    }),
    trayectos,
  };
}
