import Link from "next/link";
import type { ReactNode } from "react";

type Props = { titulo: string; detalle?: string; ayuda?: string; children?: ReactNode };

/** Pantalla completa para todo lo que no es "aquí están tus autobuses". */
export function Aviso({ titulo, detalle, ayuda, children }: Props) {
  return (
    <main className="aviso" role="status">
      <h1>{titulo}</h1>
      {detalle && <p>{detalle}</p>}
      <div className="acciones">{children}</div>
      {ayuda && <p className="pie"><Link href="/ayuda">{ayuda}</Link></p>}
    </main>
  );
}
