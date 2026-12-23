import type { CSSProperties } from "react";
import type { Linea } from "@/lib/tipos.ts";

export const colores = (l: Linea) => ({ "--linea": l.fondo, "--sobre-linea": l.texto }) as CSSProperties;

export function Placa({ linea }: { linea: Linea }) {
  return (
    <span className="placa" style={colores(linea)} data-largo={linea.numero.length > 1}>
      {linea.numero}
    </span>
  );
}
