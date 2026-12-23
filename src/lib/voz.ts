import type { Idioma } from "./textos.ts";

/** Voz natural con la clave de cada uno. Se pide desde el móvil: la clave no pasa por nuestro servidor. */
export const CLAVE_VOZ = "clave-voz";
export const HERCIOS = 24_000;

const LOCUTORA = "Sulafat";
const ESTILO: Record<Idioma, string> = {
  es: "Voz cálida y tranquila, en español de España, hablando despacio y con claridad a una persona mayor",
  gl: "Voz cálida e tranquila, en galego, falando amodo e con claridade a unha persoa maior",
};

export class FalloVoz extends Error {
  motivo: "clave" | "saldo" | "otro";
  constructor(motivo: "clave" | "saldo" | "otro") {
    super(`voz: ${motivo}`);
    this.motivo = motivo;
  }
}

export const esOpenRouter = (clave: string) => clave.startsWith("sk-or-");

export function peticionVoz(clave: string, texto: string, idioma: Idioma): [url: string, opciones: RequestInit] {
  const json = { "Content-Type": "application/json" };
  if (esOpenRouter(clave)) {
    return ["https://openrouter.ai/api/v1/audio/speech", {
      method: "POST",
      headers: { ...json, Authorization: `Bearer ${clave}` },
      body: JSON.stringify({
        model: "google/gemini-3.8-flash-lite-tts",
        input: texto,
        voice: LOCUTORA,
        instructions: ESTILO[idioma],
        response_format: "pcm",
      }),
    }];
  }
  return ["https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: { ...json, "x-goog-api-key": clave },
    body: JSON.stringify({
      model: "gemini-3.8-flash-lite-tts",
      stream: true,
      input: [{
        type: "user_input",
        content: [{ type: "text", text: texto, annotations: [{ type: "speech_metadata", style: ESTILO[idioma] }] }],
      }],
      response_format: { type: "audio" },
      generation_config: { speech_config: [{ voice: LOCUTORA }] },
    }),
  }];
}

export function motivoDe(estado: number, cuerpo: string): FalloVoz["motivo"] {
  if (estado === 401 || estado === 403 || /API_KEY_INVALID|API key not valid/i.test(cuerpo)) return "clave";
  return estado === 402 || estado === 429 ? "saldo" : "otro";
}

async function* bytesDe(r: Response): AsyncGenerator<Uint8Array> {
  const lector = r.body!.getReader();
  try {
    for (;;) {
      const { done, value } = await lector.read();
      if (done) return;
      yield value;
    }
  } finally {
    lector.cancel().catch(() => {});
  }
}

/** Gemini manda el audio en base64 dentro de eventos. */
async function* bytesDeEventos(r: Response): AsyncGenerator<Uint8Array> {
  const texto = new TextDecoder();
  let resto = "";
  for await (const trozo of bytesDe(r)) {
    const lineas = (resto + texto.decode(trozo, { stream: true })).split("\n");
    resto = lineas.pop()!;
    for (const linea of lineas) {
      if (!linea.startsWith("data:") || linea.includes("[DONE]")) continue;
      const evento = JSON.parse(linea.slice(5));
      if (evento.event_type === "error" || evento.error) throw new FalloVoz("otro");
      if (evento.delta?.type === "audio" && evento.delta.data) {
        yield Uint8Array.from(atob(evento.delta.data), (c) => c.charCodeAt(0));
      }
    }
  }
}

/** El audio según llega, ya en muestras de -1 a 1. Los dos servicios dan PCM de 16 bits a 24 kHz. */
export async function* muestrasDe(r: Response): AsyncGenerator<Float32Array<ArrayBuffer>> {
  if (!r.ok) throw new FalloVoz(motivoDe(r.status, await r.text().catch(() => "")));
  const eventos = r.headers.get("content-type")?.includes("event-stream");
  let suelto: number | undefined;
  for await (const trozo of eventos ? bytesDeEventos(r) : bytesDe(r)) {
    // Un trozo puede acabar a mitad de una muestra: el byte suelto va con el siguiente.
    const bytes = suelto === undefined ? trozo : Uint8Array.from([suelto, ...trozo]);
    suelto = bytes.length % 2 ? bytes[bytes.length - 1] : undefined;
    const n = bytes.length >> 1;
    if (!n) continue;
    const vista = new DataView(bytes.buffer, bytes.byteOffset, n * 2);
    yield Float32Array.from({ length: n }, (_, i) => vista.getInt16(i * 2, true) / 32768);
  }
}
