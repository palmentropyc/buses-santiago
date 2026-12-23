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

/**
 * El certificado de Amazon si la cadena es válida hasta una autoridad reconocida; si no, null.
 * Basta con que algún eslabón lo sea: Amazon añade al final una autoridad antigua que Node ya no incluye.
 */
export function certificadoValido(
  pem: string, ahora = Date.now(), raices: readonly string[] = rootCertificates,
): X509Certificate | null {
  const cadena = (pem.match(/-----BEGIN CERTIFICATE-----[^-]+-----END CERTIFICATE-----/g) ?? [])
    .map((c) => new X509Certificate(c));
  if (!cadena.length || !cadena[0].checkHost("echo-api.amazon.com")) return null;
  const reconocidas = raices.map((r) => new X509Certificate(r));
  const vigente = (c: X509Certificate) => Date.parse(c.validFrom) <= ahora && ahora <= Date.parse(c.validTo);
  const emitido = (c: X509Certificate, por: X509Certificate) =>
    por.ca && vigente(por) && c.checkIssued(por) && c.verify(por.publicKey);

  for (const [i, c] of cadena.entries()) {
    if (!vigente(c) || (i > 0 && !emitido(cadena[i - 1], c))) return null;
    if (reconocidas.some((r) => (i > 0 && r.fingerprint256 === c.fingerprint256) || emitido(c, r))) return cadena[0];
  }
  return null;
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
