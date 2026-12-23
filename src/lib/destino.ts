import type { Parada, Red, Trayecto } from "./tipos.ts";

/** Sitios que sirven para orientarse en las líneas circulares, que no tienen un final. */
const REFERENCIAS: [RegExp, string][] = [
  [/^Hospital Clínico/, "Hospital Clínico"],
  [/^Hospital Provincial/, "Hospital Provincial"],
  [/Estación\)?$|^Hórreo Estación/, "Estación"],
  [/^Praza de Galicia/, "Praza de Galicia"],
  [/Área Central/, "Área Central"],
  [/^Cidade da Cultura/, "Cidade da Cultura"],
  [/^Porta do Camiño/, "Porta do Camiño"],
  [/^San Clemente/, "Alameda"],
  [/^San Caetano|^Anxo Casal .*Xunta/, "San Caetano"],
  [/^Avenida Castelao/, "Vite"],
  [/^Burgo das Nacións/, "Burgo das Nacións"],
  [/Fontes do Sar/, "Sar"],
  [/^Restollal/, "Restollal"],
  [/^Benéfica de Conxo/, "Conxo"],
];

export type Indice = {
  red: Red;
  paradas: Map<string, Parada>;
  lineas: Map<string, Red["lineas"][number]>;
  porLinea: Map<string, Trayecto[]>;
};

export function indexar(red: Red): Indice {
  const porLinea = new Map<string, Trayecto[]>();
  for (const t of red.trayectos) porLinea.set(t.linea, [...(porLinea.get(t.linea) ?? []), t]);
  return {
    red,
    paradas: new Map(red.paradas.map((p) => [p.codigo, p])),
    lineas: new Map(red.lineas.map((l) => [l.codigo, l])),
    porLinea,
  };
}

const completo = (p: Parada | undefined) => (p ? `${p.nombre} ${p.detalle}`.trim() : "");

type Variante = { trayecto: Trayecto; siguientes: string[] };

/** Variantes de la línea que pasan por la parada, con las paradas que les quedan por delante. */
function variantes(ix: Indice, parada: string, linea: string): Variante[] {
  const todas: Variante[] = [];
  for (const trayecto of ix.porLinea.get(linea) ?? []) {
    const i = trayecto.paradas.indexOf(parada);
    if (i < 0 || (!trayecto.circular && i === trayecto.paradas.length - 1)) continue;
    const siguientes = trayecto.circular
      ? [...trayecto.paradas.slice(i + 1), ...trayecto.paradas.slice(1, i)]
      : trayecto.paradas.slice(i + 1);
    todas.push({ trayecto, siguientes });
  }
  const diurnas = todas.filter((v) => !v.trayecto.nocturno);
  return diurnas.length ? diurnas : todas;
}

function referencias(ix: Indice, parada: string, siguientes: string[]): string[] {
  const buscar = (c: string) => REFERENCIAS.find(([re]) => re.test(completo(ix.paradas.get(c))))?.[1];
  const aqui = buscar(parada);
  const vistas: string[] = [];
  for (const c of siguientes) {
    const r = buscar(c);
    if (r && r !== aqui && !vistas.includes(r)) vistas.push(r);
    if (vistas.length === 2) break;
  }
  return vistas;
}

/**
 * Hacia dónde va una línea desde una parada. La API de tiempos no lo dice.
 * - Un destino: el autobús va seguro hacia ahí.
 * - Dos: circular (dos referencias por las que pasa) o parada con los dos sentidos.
 */
export function destinos(ix: Indice, parada: string, linea: string): { sitios: string[]; circular: boolean } {
  const vs = variantes(ix, parada, linea);
  if (!vs.length) return { sitios: [], circular: false };
  if (vs[0].trayecto.circular) {
    return { sitios: referencias(ix, parada, vs[0].siguientes), circular: true };
  }

  const candidatos = [...new Set(vs.map((v) => v.trayecto.destino))];
  if (candidatos.length === 1) return { sitios: candidatos, circular: false };

  // Destino por el que pasan todas las variantes: "Vidán" si unas acaban ahí y otras siguen a Roxos.
  const finales = (sitio: string) =>
    vs.filter((v) => v.trayecto.destino === sitio).map((v) => ix.paradas.get(v.siguientes.at(-1)!)?.nombre);
  const pasaPor = (v: Variante, sitio: string) => {
    if (v.trayecto.segmentos.indexOf(sitio) > 0) return true;
    const nombres = v.siguientes.map((c) => ix.paradas.get(c));
    return nombres.some((p) => completo(p).includes(sitio) || finales(sitio).includes(p?.nombre));
  };
  const comunes = candidatos.filter((sitio) => vs.every((v) => pasaPor(v, sitio)));
  if (comunes.length) {
    const largo = (sitio: string) =>
      Math.min(...vs.filter((v) => v.trayecto.destino === sitio).map((v) => v.siguientes.length));
    return { sitios: [comunes.sort((a, b) => largo(a) - largo(b))[0]], circular: false };
  }
  return { sitios: candidatos.slice(0, 2), circular: false };
}

/** Paradas por las que pasa seguro el autobús después de esta; si hay variantes, solo las comunes. */
export function siguientesParadas(ix: Indice, parada: string, linea: string): Parada[] {
  const vs = variantes(ix, parada, linea);
  if (!vs.length) return [];
  return vs[0].siguientes
    .filter((c) => vs.every((v) => v.siguientes.includes(c)))
    .map((c) => ix.paradas.get(c))
    .filter((p): p is Parada => !!p);
}
