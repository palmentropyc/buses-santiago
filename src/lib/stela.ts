import type { Llegada, Tiempos } from "./tipos.ts";

const URL_TIEMPOS =
  "https://bus.stela.gal/wp-content/plugins/abus-santiago-plugin/tiempo-real.php?ruta=paradas";

type TiempoOficial = {
  esEmpresaPropia: boolean;
  codigoParada: string;
  codigoLinea: string;
  minutos: number;
};

export function leerTiempos(codigos: string[], oficiales: TiempoOficial[]): Tiempos {
  const tiempos: Tiempos = Object.fromEntries(codigos.map((c) => [c, [] as Llegada[]]));
  for (const t of oficiales) {
    if (!t.esEmpresaPropia || !tiempos[t.codigoParada] || !Number.isFinite(t.minutos)) continue;
    tiempos[t.codigoParada].push({ linea: t.codigoLinea, minutos: Math.max(0, Math.round(t.minutos)) });
  }
  for (const lista of Object.values(tiempos)) lista.sort((a, b) => a.minutos - b.minutos);
  return tiempos;
}

export async function pedirTiempos(codigos: string[], limite = 8000): Promise<Tiempos> {
  const r = await fetch(URL_TIEMPOS, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ codigosParada: codigos, tipoLinea: "U" }),
    cache: "no-store",
    signal: AbortSignal.timeout(limite),
  });
  if (!r.ok) throw new Error(`STELA tiempos: ${r.status}`);
  const oficiales = (await r.json())?.data?.tiempos;
  // Sin esta comprobación, un cambio de formato parecería "no viene ningún autobús".
  if (!Array.isArray(oficiales)) throw new Error("STELA tiempos: respuesta desconocida");
  return leerTiempos(codigos, oficiales);
}
