"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { decir } from "@/lib/altavoz.ts";
import { guardar, leer } from "@/lib/memoria.ts";
import { CLAVE_VOZ, esOpenRouter, FalloVoz } from "@/lib/voz.ts";

const CAMBIO = "cambio-clave-voz";
const suscribir = (avisar: () => void) => {
  window.addEventListener(CAMBIO, avisar);
  return () => window.removeEventListener(CAMBIO, avisar);
};
const poner = (clave: string | null) => {
  guardar(CLAVE_VOZ, clave);
  window.dispatchEvent(new Event(CAMBIO));
};

const PRUEBA = "Hola. Esta es la voz que te dirá los autobuses. El 7, hacia Aríns, llega en 4 minutos.";
const FALLOS = {
  clave: "Esa clave no funciona. Cópiala otra vez, entera.",
  saldo: "La clave es buena, pero no le queda saldo o ha llegado a su límite.",
  otro: "No se ha podido probar. Comprueba la conexión e inténtalo otra vez.",
};

export function ConfigurarVoz() {
  const guardada = useSyncExternalStore(suscribir, () => leer<string>(CLAVE_VOZ), () => null);
  const [escrita, setEscrita] = useState("");
  const [probando, setProbando] = useState(false);
  const [estado, setEstado] = useState("");
  const turno = useRef<AbortController>(undefined);
  useEffect(() => () => turno.current?.abort(), []);

  async function probar(clave: string) {
    turno.current?.abort();
    const { signal } = (turno.current = new AbortController());
    setProbando(true);
    setEstado("Probando la voz…");
    try {
      await decir(clave, PRUEBA, "es", signal, () => {
        poner(clave);
        setEscrita("");
        setEstado(leer(CLAVE_VOZ) === clave
          ? "Funciona. La clave ha quedado guardada en este móvil."
          : "Funciona, pero este navegador no deja guardar la clave.");
      });
    } catch (e) {
      if (signal.aborted) return;
      setEstado(FALLOS[e instanceof FalloVoz ? e.motivo : "otro"]);
    }
    setProbando(false);
  }

  async function pegar() {
    try {
      setEscrita((await navigator.clipboard.readText()).trim());
      setEstado("");
    } catch {
      setEstado("El móvil no ha dejado pegar. Mantén el dedo sobre el recuadro y elige «Pegar».");
    }
  }

  return (
    <div className="voz">
      {guardada ? (
        <>
          <p>La voz natural está puesta, con una clave de {esOpenRouter(guardada) ? "OpenRouter" : "Gemini"}.</p>
          <div className="acciones">
            <button type="button" className="boton" disabled={probando} onClick={() => probar(guardada)}>
              Probar la voz
            </button>
            <button
              type="button" className="boton claro"
              onClick={() => {
                turno.current?.abort();
                poner(null);
                setProbando(false);
                setEstado("Clave quitada. Ahora lee la voz del móvil.");
              }}
            >
              Quitar la clave
            </button>
          </div>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (escrita.trim()) void probar(escrita.trim());
          }}
        >
          <label htmlFor="clave-voz">Clave de Gemini o de OpenRouter</label>
          <input
            id="clave-voz" type="password" autoComplete="off" autoCapitalize="none" spellCheck={false}
            value={escrita} onChange={(e) => setEscrita(e.target.value)}
          />
          <div className="acciones">
            <button type="button" className="boton claro" onClick={pegar}>Pegar</button>
            <button type="submit" className="boton" disabled={probando || !escrita.trim()}>Guardar y probar</button>
          </div>
        </form>
      )}
      <p role="status">{estado}</p>
    </div>
  );
}
