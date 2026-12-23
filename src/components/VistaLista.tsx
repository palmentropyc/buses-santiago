import { minutosAndando } from "@/lib/cerca.ts";
import type { Indice } from "@/lib/destino.ts";
import type { Textos } from "@/lib/textos.ts";
import type { Tiempos } from "@/lib/tipos.ts";
import { Atras } from "./Iconos.tsx";
import { Placa } from "./Placa.tsx";
import type { ParadaVista } from "./VistaParada.tsx";

type Props = {
  ix: Indice;
  t: Textos;
  titulo: string;
  paradas: ParadaVista[];
  tiempos: Tiempos;
  actual?: string;
  alElegir: (codigo: string) => void;
  alVolver: () => void;
};

export function VistaLista({ ix, t, titulo, paradas, tiempos, actual, alElegir, alVolver }: Props) {
  return (
    <>
      <header className="cabecera">
        <h1 data-talla="media">{titulo}</h1>
      </header>
      <main>
        <ul className="paradas">
          {paradas.map((p) => {
            const lineas = [...new Set((tiempos[p.codigo] ?? []).map((l) => l.linea))].flatMap((c) => ix.lineas.get(c) ?? []);
            return (
              <li key={p.codigo}>
                <button type="button" aria-current={p.codigo === actual || undefined} onClick={() => alElegir(p.codigo)}>
                  <strong>{p.nombre}</strong>
                  {p.detalle && <span>{p.detalle}</span>}
                  {p.metros !== undefined && (
                    <span>{p.metros <= 30 ? t.alLado : t.andando(minutosAndando(p.metros))}</span>
                  )}
                  {lineas.length > 0 && (
                    <span className="placas">
                      {lineas.map((l) => <Placa key={l.codigo} linea={l} />)}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </main>
      <nav className="barra">
        <button type="button" className="boton" onClick={alVolver}>
          <Atras />
          <span>{t.volver}</span>
        </button>
      </nav>
    </>
  );
}
