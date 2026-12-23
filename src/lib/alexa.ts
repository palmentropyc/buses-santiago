import { verify, X509Certificate } from "node:crypto";
import { rootCertificates } from "node:tls";

/** https://developer.amazon.com/en-US/docs/alexa/custom-skills/host-a-custom-skill-as-a-web-service.html */
const MARGEN = 150_000;

export type PeticionAlexa = {
  session?: { application?: { applicationId?: string } };
  context?: { System?: { application?: { applicationId?: string } } };
  request: { type: string; timestamp: string; intent?: { name: string } };
};

export function urlDeCertificado(texto: string | null): URL | null {
  if (!texto || !URL.canParse(texto)) return null;
  const url = new URL(texto);
  const bien = url.protocol === "https:" && url.hostname === "s3.amazonaws.com" && url.port === "" &&
    url.pathname.startsWith("/echo.api/");
  return bien ? url : null;
}

/** El certificado de Amazon si la cadena es válida hasta una autoridad reconocida; si no, null. */
export function certificadoValido(
  pem: string, ahora = Date.now(), raices: readonly string[] = rootCertificates,
): X509Certificate | null {
  const cadena = (pem.match(/-----BEGIN CERTIFICATE-----[^-]+-----END CERTIFICATE-----/g) ?? [])
    .map((c) => new X509Certificate(c));
  if (!cadena.length || !cadena[0].checkHost("echo-api.amazon.com")) return null;
  if (!cadena.every((c) => Date.parse(c.validFrom) <= ahora && ahora <= Date.parse(c.validTo))) return null;
  const emitido = (c: X509Certificate, por: X509Certificate) => c.checkIssued(por) && c.verify(por.publicKey);
  if (!cadena.slice(1).every((por, i) => por.ca && emitido(cadena[i], por))) return null;
  const ultimo = cadena.at(-1)!;
  const reconocido = raices.some((r) => {
    const raiz = new X509Certificate(r);
    return raiz.fingerprint256 === ultimo.fingerprint256 || emitido(ultimo, raiz);
  });
  return reconocido ? cadena[0] : null;
}

export function firmaValida(cuerpo: string, firma: string | null, certificado: X509Certificate): boolean {
  return !!firma && verify("sha256", Buffer.from(cuerpo), certificado.publicKey, Buffer.from(firma, "base64"));
}

export const esReciente = (p: PeticionAlexa, ahora = Date.now()) =>
  Math.abs(ahora - Date.parse(p.request?.timestamp)) <= MARGEN;

export const skillDe = (p: PeticionAlexa) =>
  p.context?.System?.application?.applicationId ?? p.session?.application?.applicationId;

export const respuesta = (texto?: string) => ({
  version: "1.0",
  response: { ...(texto && { outputSpeech: { type: "PlainText", text: texto } }), shouldEndSession: true },
});
