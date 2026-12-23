import { destinos, type Indice } from "./destino.ts";
import type { Textos } from "./textos.ts";
import type { Linea, Llegada, Parada } from "./tipos.ts";

export type Fila = { linea: Linea; minutos: number; sitio: string };

export function filas(ix: Indice, t: Textos, parada: string, llegadas: Llegada[]): Fila[] {
  return llegadas.flatMap(({ linea: codigo, minutos }) => {
    const linea = ix.lineas.get(codigo);
    if (!linea) return [];
    const { sitios, circular } = destinos(ix, parada, codigo);
    return [{ linea, minutos, sitio: sitios.join(circular ? ` ${t.y} ` : ` ${t.o} `) }];
  });
}

const frases = (t: Textos, lista: Fila[]) =>
  lista.slice(0, 5).map((f) => t.vozLinea(f.linea.numero, f.sitio, f.minutos)).join(" ");

export function textoHablado(t: Textos, parada: Parada, lista: Fila[]): string {
  const nombre = [parada.nombre, parada.detalle].filter(Boolean).join(", ");
  return `${nombre}. ${lista.length ? frases(t, lista) : `${t.sinBuses}.`}`;
}

/** Varias paradas juntas, como las dos aceras de una calle: el destino ya dice de qué lado es cada autobús. */
export function textoDeVarias(t: Textos, lista: Fila[]): string {
  return lista.length ? frases(t, [...lista].sort((a, b) => a.minutos - b.minutos)) : `${t.sinBuses}.`;
}
