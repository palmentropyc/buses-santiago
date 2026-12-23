import { destinos, siguientesParadas, type Indice } from "@/lib/destino.ts";
import type { Textos } from "@/lib/textos.ts";
import type { Linea } from "@/lib/tipos.ts";
import { Atras } from "./Iconos.tsx";
import { colores } from "./Placa.tsx";

type Props = { ix: Indice; t: Textos; parada: string; linea: Linea; minutos: number | undefined; alVolver: () => void };

export function VistaLinea({ ix, t, parada, linea, minutos, alVolver }: Props) {
  const { sitios, circular } = destinos(ix, parada, linea.codigo);
  const paradas = siguientesParadas(ix, parada, linea.codigo);
  // Con dos destinos posibles no se sabe el recorrido: mejor no enseñar uno que puede no ser.
  const dudoso = !circular && sitios.length > 1;
  return (
    <>
      <header className="cabecera linea" style={colores(linea)}>
        <h1>
          <span className="numero">{linea.numero}</span>
          {minutos !== undefined && (
            <span className="minutos">
              {minutos <= 0 ? <span className="ya">{t.yaLlega}</span> : <>{minutos}<small>min</small></>}
            </span>
          )}
        </h1>
        <p className="sitio">{sitios.join(circular ? ` ${t.y} ` : ` ${t.o} `)}</p>
      </header>
      <main>
        {!dudoso && paradas.length > 0 && (
          <>
            <h2>{t.paraEn}</h2>
            <ol className="recorrido">
              {paradas.map((p) => (
                <li key={p.codigo}>
                  {p.nombre}
                  {p.detalle && <span>{p.detalle}</span>}
                </li>
              ))}
            </ol>
          </>
        )}
        {dudoso && <p className="mensaje">{t.siguePor}</p>}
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
