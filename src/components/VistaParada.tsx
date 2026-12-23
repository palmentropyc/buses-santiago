import Link from "next/link";
import { minutosAndando } from "@/lib/cerca.ts";
import type { Indice } from "@/lib/destino.ts";
import { filas, textoHablado } from "@/lib/hablado.ts";
import { TELEFONO, type Textos } from "@/lib/textos.ts";
import type { Llegada, Parada } from "@/lib/tipos.ts";
import { Altavoz, Cuadrado, Poste, Telefono } from "./Iconos.tsx";
import { colores, Placa } from "./Placa.tsx";

export type ParadaVista = Parada & { metros?: number };

const talla = (nombre: string) => (nombre.length <= 15 ? "grande" : nombre.length <= 24 ? "media" : "larga");

export function Cabecera({ parada, t }: { parada: ParadaVista; t: Textos }) {
  const m = parada.metros;
  return (
    <header className="cabecera">
      <h1 data-talla={talla(parada.nombre)}>{parada.nombre}</h1>
      {parada.detalle && <p className="detalle">{parada.detalle}</p>}
      {m !== undefined && <p className="distancia">{m <= 30 ? t.alLado : t.andando(minutosAndando(m))}</p>}
    </header>
  );
}

export function BotonLlamar({ t }: { t: Textos }) {
  return (
    <a className="boton claro" href={`tel:${TELEFONO.replaceAll(" ", "")}`}>
      <Telefono />
      <span>{t.llamar}</span>
    </a>
  );
}

type Props = {
  ix: Indice;
  t: Textos;
  parada: ParadaVista;
  /** undefined: todavía cargando. */
  llegadas: Llegada[] | undefined;
  fallo: boolean;
  hablando: boolean;
  alHablar: (texto: string) => void;
  alCallar: () => void;
  alAbrirLinea: (linea: string) => void;
  alPedirOtra: () => void;
};

export function VistaParada(p: Props) {
  const { ix, t, parada, llegadas, fallo } = p;
  const lista = filas(ix, t, parada.codigo, llegadas ?? []);
  const voz = fallo ? `${t.sinConexion}. ${t.sinConexionDetalle}` : textoHablado(t, parada, lista);

  return (
    <>
      <Cabecera parada={parada} t={t} />
      <main>
        {fallo ? (
          <div className="mensaje" role="status">
            <p className="titular">{t.sinConexion}</p>
            <p>{t.sinConexionDetalle}</p>
          </div>
        ) : !llegadas ? (
          <div className="mensaje" aria-busy="true" />
        ) : !lista.length ? (
          <div className="mensaje" role="status">
            <p className="titular">{t.sinBuses}</p>
            <p>{t.sinBusesDetalle}</p>
            <BotonLlamar t={t} />
          </div>
        ) : (
          <ul className="buses">
            {lista.map((f) => (
              <li key={f.linea.codigo + lista.filter((o) => o.linea === f.linea).indexOf(f)}>
                <button
                  type="button"
                  className="bus"
                  style={colores(f.linea)}
                  data-llega={f.minutos <= 1}
                  aria-label={t.vozLinea(f.linea.numero, f.sitio, f.minutos)}
                  onClick={() => p.alAbrirLinea(f.linea.codigo)}
                >
                  <Placa linea={f.linea} />
                  <span className="cuando">
                    {f.minutos <= 0 ? (
                      <span className="ya">{t.yaLlega}</span>
                    ) : (
                      <span className="minutos">
                        {f.minutos}
                        <small>min</small>
                      </span>
                    )}
                    <span className="sitio">{f.sitio}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="pie">
          {t.aviso} <Link href="/ayuda">{t.ayuda}</Link>
        </p>
      </main>
      <nav className="barra">
        <button
          type="button"
          className="boton"
          disabled={!llegadas && !fallo}
          onClick={() => (p.hablando ? p.alCallar() : p.alHablar(voz))}
        >
          {p.hablando ? <Cuadrado /> : <Altavoz />}
          <span>{p.hablando ? t.parar : t.escuchar}</span>
        </button>
        <button type="button" className="boton" onClick={p.alPedirOtra}>
          <Poste />
          <span>{t.otraParada}</span>
        </button>
      </nav>
    </>
  );
}
