import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createSign } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { certificadoValido, esReciente, firmaValida, urlDeCertificado } from "../src/lib/alexa.ts";
import { indexar } from "../src/lib/destino.ts";
import { filas, textoDeVarias } from "../src/lib/hablado.ts";
import { TEXTOS } from "../src/lib/textos.ts";
import type { Red } from "../src/lib/tipos.ts";

const dir = mkdtempSync(join(tmpdir(), "alexa-"));
after(() => rmSync(dir, { recursive: true }));
const f = (n: string) => join(dir, n);
const openssl = (...a: string[]) => execFileSync("openssl", a, { cwd: dir, stdio: "pipe" });
const autoridad = (n: string) => openssl("req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", `${n}.key`, "-out", `${n}.pem`, "-days", "30", "-subj", `/CN=${n}`);
const emitir = (n: string, host: string, ca: string) => {
  writeFileSync(f(`${n}.ext`), `subjectAltName=DNS:${host}\n`);
  openssl("req", "-newkey", "rsa:2048", "-nodes", "-keyout", `${n}.key`, "-out", `${n}.csr`, "-subj", `/CN=${host}`);
  openssl("x509", "-req", "-in", `${n}.csr`, "-CA", `${ca}.pem`, "-CAkey", `${ca}.key`, "-CAcreateserial", "-out", `${n}.pem`, "-days", "30", "-extfile", `${n}.ext`);
};
const pem = (n: string) => readFileSync(f(`${n}.pem`), "utf8");
autoridad("buena");
autoridad("ajena");
emitir("amazon", "echo-api.amazon.com", "buena");
emitir("otro", "example.com", "buena");
emitir("falso", "echo-api.amazon.com", "ajena");

test("solo se aceptan certificados de la dirección de Amazon", () => {
  assert.ok(urlDeCertificado("https://s3.amazonaws.com/echo.api/echo-api-cert.pem"));
  assert.ok(urlDeCertificado("https://s3.amazonaws.com:443/echo.api/../echo.api/echo-api-cert.pem"));
  for (const mala of [null, "", "http://s3.amazonaws.com/echo.api/c.pem", "https://notamazon.com/echo.api/c.pem",
    "https://s3.amazonaws.com/EcHo.aPi/c.pem", "https://s3.amazonaws.com/invalid.path/c.pem",
    "https://s3.amazonaws.com/echo.api/../otro/c.pem", "https://s3.amazonaws.com:563/echo.api/c.pem"]) {
    assert.equal(urlDeCertificado(mala), null, String(mala));
  }
});

test("la cadena tiene que ser de Amazon, estar vigente y acabar en una autoridad reconocida", () => {
  const raices = [pem("buena")];
  const ahora = Date.now();
  assert.ok(certificadoValido(pem("amazon") + pem("buena"), ahora, raices));
  assert.ok(certificadoValido(pem("amazon"), ahora, raices));
  assert.equal(certificadoValido(pem("otro") + pem("buena"), ahora, raices), null, "otro dominio");
  assert.equal(certificadoValido(pem("falso") + pem("ajena"), ahora, raices), null, "autoridad desconocida");
  assert.equal(certificadoValido(pem("falso") + pem("buena"), ahora, raices), null, "cadena rota");
  assert.equal(certificadoValido(pem("amazon"), ahora + 60 * 86_400_000, raices), null, "caducado");
  assert.equal(certificadoValido("", ahora, raices), null);
  // Lo que venga detrás de una autoridad reconocida no importa: así son las cadenas de Amazon.
  assert.ok(certificadoValido(pem("amazon") + pem("buena") + pem("ajena"), ahora, raices));
});

test("la firma cubre el cuerpo exacto", () => {
  const cert = certificadoValido(pem("amazon"), Date.now(), [pem("buena")])!;
  const cuerpo = '{"request":{"type":"LaunchRequest"},"x":"ñ"}';
  const firma = createSign("sha256").update(cuerpo).sign(readFileSync(f("amazon.key")), "base64");
  assert.ok(firmaValida(cuerpo, firma, cert));
  assert.ok(!firmaValida(cuerpo + " ", firma, cert));
  assert.ok(!firmaValida(cuerpo, null, cert));
});

test("no se aceptan peticiones viejas ni sin fecha", () => {
  const a = (timestamp: string) => esReciente({ request: { type: "LaunchRequest", timestamp } });
  assert.ok(a(new Date().toISOString()));
  assert.ok(!a(new Date(Date.now() - 200_000).toISOString()));
  assert.ok(!a("nada"));
});

test("dos paradas enfrentadas se leen juntas y por orden de llegada", () => {
  const red: Red = JSON.parse(readFileSync(new URL("../src/data/red.json", import.meta.url), "utf8"));
  const ix = indexar(red);
  const linea = (n: string) => red.lineas.find((l) => l.numero === n)!.codigo;
  const t = TEXTOS.es;
  const lista = [...filas(ix, t, "000410", [{ linea: linea("7"), minutos: 9 }]), ...filas(ix, t, "000409", [{ linea: linea("5"), minutos: 1 }])];
  assert.equal(textoDeVarias(t, lista), "El 5, hacia Romaño, llega en 1 minuto. El 7, hacia Aríns, llega en 9 minutos.");
  assert.equal(textoDeVarias(t, []), "Ahora no viene ningún autobús.");
});
