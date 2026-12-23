import type { Idioma } from "./textos.ts";
import { FalloVoz, HERCIOS, muestrasDe, peticionVoz } from "./voz.ts";

/** Lo normal es que empiece antes de 2 s. Si se atasca más de esto, vale más la voz del móvil. */
const PACIENCIA = 6_000;

let contexto: AudioContext | undefined;

/**
 * Dice el texto con voz natural y termina cuando acaba de sonar.
 * Hay que llamarla dentro de un toque: si no, el iPhone no deja sonar nada.
 */
export async function decir(
  clave: string, texto: string, idioma: Idioma, senal: AbortSignal, alEmpezar?: () => void,
): Promise<void> {
  // A la misma frecuencia que la voz: si no, cada trozo se convierte por separado y podría chascar en las uniones.
  const ctx = (contexto ??= new AudioContext({ sampleRate: HERCIOS }));
  // Para que suene aunque el iPhone esté en silencio.
  const sesion = (navigator as { audioSession?: { type: string } }).audioSession;
  if (sesion) sesion.type = "playback";
  void ctx.resume();

  const corte = new AbortController();
  const cortar = () => corte.abort();
  senal.addEventListener("abort", cortar);
  let reloj = setTimeout(cortar, PACIENCIA);
  const sonando = new Set<AudioBufferSourceNode>();
  let fin = 0;

  try {
    const [url, opciones] = peticionVoz(clave, texto, idioma);
    for await (const muestras of muestrasDe(await fetch(url, { ...opciones, signal: corte.signal }))) {
      clearTimeout(reloj);
      if (ctx.state !== "running") throw new FalloVoz("otro");
      if (!fin) alEmpezar?.();
      const trozo = ctx.createBuffer(1, muestras.length, HERCIOS);
      trozo.copyToChannel(muestras, 0);
      const fuente = ctx.createBufferSource();
      fuente.buffer = trozo;
      fuente.connect(ctx.destination);
      fuente.onended = () => sonando.delete(fuente);
      fin = Math.max(fin, ctx.currentTime + 0.12);
      fuente.start(fin);
      fin += trozo.duration;
      sonando.add(fuente);
      reloj = setTimeout(cortar, PACIENCIA);
    }
    clearTimeout(reloj);
    if (!fin) throw new FalloVoz("otro");
    await new Promise<void>((listo, mal) => {
      const espera = setTimeout(listo, (fin - ctx.currentTime) * 1000 + 100);
      corte.signal.addEventListener("abort", () => {
        clearTimeout(espera);
        mal(new FalloVoz("otro"));
      });
    });
  } finally {
    clearTimeout(reloj);
    senal.removeEventListener("abort", cortar);
    corte.abort();
    for (const fuente of sonando) fuente.stop();
  }
}
