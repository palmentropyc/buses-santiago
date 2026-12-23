import type { Parada, Posicion, Tiempos } from "./tipos.ts";

/** Más allá de esto no tiene sentido hablar de "tu parada". */
export const RADIO_MAXIMO = 2000;
/** Una parada con autobuses gana a otra vacía si está como mucho estos metros más lejos. */
const MARGEN_CON_BUSES = 250;
/** El GPS baila: no se cambia de parada por menos de esta diferencia. */
const MARGEN_CAMBIO = 40;

export type ParadaCerca = Parada & { metros: number };

export function distancia(a: Posicion, b: Posicion): number {
  const rad = Math.PI / 180;
  const x = (b.lon - a.lon) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  const y = (b.lat - a.lat) * rad;
  return Math.hypot(x, y) * 6371000;
}

export function masCercanas(paradas: Parada[], aqui: Posicion, cuantas: number): ParadaCerca[] {
  return paradas
    .map((p) => ({ ...p, metros: distancia(aqui, p) }))
    .sort((a, b) => a.metros - b.metros)
    .slice(0, cuantas);
}

/** Minutos andando a paso de persona mayor (50 m/min) y contando que las calles no van en línea recta. */
export function minutosAndando(metros: number): number {
  return Math.max(1, Math.round((metros * 1.3) / 50));
}

export function elegirParada(cercanas: ParadaCerca[], tiempos: Tiempos, actual?: string): ParadaCerca | undefined {
  const conBuses = (p: ParadaCerca) => (tiempos[p.codigo]?.length ?? 0) > 0;
  const primera = cercanas[0];
  if (!primera) return undefined;
  const mejor =
    cercanas.find((p) => conBuses(p) && p.metros <= primera.metros + MARGEN_CON_BUSES) ?? primera;
  const anterior = cercanas.find((p) => p.codigo === actual);
  if (anterior && anterior.metros - mejor.metros < MARGEN_CAMBIO && conBuses(anterior) === conBuses(mejor)) {
    return anterior;
  }
  return mejor;
}
