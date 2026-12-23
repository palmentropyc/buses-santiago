import respaldo from "@/data/red.json";
import {
  certificadoValido, esReciente, firmaValida, respuesta, skillDe, urlDeCertificado, type PeticionAlexa,
} from "@/lib/alexa.ts";
import { indexar } from "@/lib/destino.ts";
import { filas, textoDeVarias } from "@/lib/hablado.ts";
import { pedirTiempos } from "@/lib/stela.ts";
import { TEXTOS } from "@/lib/textos.ts";
import type { Red } from "@/lib/tipos.ts";

const certificados = new Map<string, string>();

async function vieneDeAlexa(request: Request, cuerpo: string): Promise<boolean> {
  const url = urlDeCertificado(request.headers.get("signaturecertchainurl"));
  if (!url) return false;
  let pem = certificados.get(url.href);
  if (!pem) {
    const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(3000) });
    if (!r.ok) return false;
    pem = await r.text();
  }
  const certificado = certificadoValido(pem);
  if (!certificado || !firmaValida(cuerpo, request.headers.get("signature-256"), certificado)) return false;
  certificados.set(url.href, pem);
  return true;
}

async function redActual(origen: string): Promise<Red> {
  try {
    const r = await fetch(new URL("/api/red", origen), { signal: AbortSignal.timeout(1500) });
    if (r.ok) return (await r.json()) as Red;
  } catch {}
  return respaldo as Red;
}

/** Skill privada: lee los autobuses de las paradas de ALEXA_PARADAS, separadas por comas. */
export async function POST(request: Request) {
  const { ALEXA_SKILL_ID: skill, ALEXA_PARADAS: paradas } = process.env;
  if (!skill || !paradas) return new Response(null, { status: 404 });

  const cuerpo = await request.text();
  let peticion: PeticionAlexa;
  try {
    peticion = JSON.parse(cuerpo);
    if (!esReciente(peticion) || skillDe(peticion) !== skill || !(await vieneDeAlexa(request, cuerpo))) {
      return new Response(null, { status: 400 });
    }
  } catch {
    return new Response(null, { status: 400 });
  }

  const { type, intent } = peticion.request;
  const callar = type === "SessionEndedRequest" || /^AMAZON\.(Stop|Cancel|NavigateHome)Intent$/.test(intent?.name ?? "");
  if (callar) return Response.json(respuesta());

  try {
    const codigos = paradas.split(",").map((c) => c.trim());
    // Alexa espera 8 s como mucho.
    const [red, tiempos] = await Promise.all([redActual(request.url), pedirTiempos(codigos, 5000)]);
    const ix = indexar(red);
    return Response.json(respuesta(textoDeVarias(TEXTOS.es, codigos.flatMap((c) => filas(ix, TEXTOS.es, c, tiempos[c])))));
  } catch (error) {
    console.error(error);
    return Response.json(respuesta("Ahora no puedo ver los autobuses. Pregúntame otra vez dentro de un momento."));
  }
}
