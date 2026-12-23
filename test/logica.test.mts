import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { elegirParada, masCercanas, minutosAndando } from "../src/lib/cerca.ts";
import { contraste } from "../src/lib/color.ts";
import { destinos, indexar, siguientesParadas } from "../src/lib/destino.ts";
import { partirNombre } from "../src/lib/nombres.ts";
import { leerTiempos } from "../src/lib/stela.ts";
import { motivoDe, muestrasDe, peticionVoz } from "../src/lib/voz.ts";
import type { Red } from "../src/lib/tipos.ts";

const red: Red = JSON.parse(readFileSync(new URL("../src/data/red.json", import.meta.url), "utf8"));
const ix = indexar(red);
const linea = (n: string) => red.lineas.find((l) => l.numero === n)!.codigo;
const va = (parada: string, n: string) => destinos(ix, parada, linea(n)).sitios;

test("nombres sin abreviaturas y con el detalle aparte", () => {
  assert.deepEqual(partirNombre("Senra nº 14"), { nombre: "Senra 14", detalle: "" });
  assert.deepEqual(partirNombre("San Clemente (IES Rosalía de Castro)"), {
    nombre: "San Clemente", detalle: "IES Rosalía de Castro" });
  assert.deepEqual(partirNombre("París (c. Bruxelas, st. centro)"), {
    nombre: "París", detalle: "Cruce Bruxelas, sentido centro" });
  assert.deepEqual(partirNombre("Avda. Xoán Carlos I - Igrexa do Pilar"), {
    nombre: "Avenida Xoán Carlos I", detalle: "Igrexa do Pilar" });
});

test("destino único aunque haya variantes que siguen más allá", () => {
  assert.deepEqual(va("000599", "3"), ["Vidán"]);
  assert.deepEqual(va("000599", "1"), ["Hospital Clínico"]);
  assert.deepEqual(va("000599", "5"), ["A Rocha"]);
});

test("las circulares dan dos referencias de lo que viene después", () => {
  const { sitios, circular } = destinos(ix, "000554", linea("C2"));
  assert.equal(circular, true);
  assert.deepEqual(sitios, ["Vite", "San Caetano"]);
});

test("toda parada con línea tiene destino, y casi siempre uno solo", () => {
  let total = 0, dudosos = 0;
  for (const p of red.paradas) for (const l of red.lineas) {
    const pasa = red.trayectos.some((t) => t.linea === l.codigo && t.paradas.slice(0, -1).includes(p.codigo));
    if (!pasa) continue;
    const d = destinos(ix, p.codigo, l.codigo);
    total++;
    assert.ok(d.sitios.length > 0, `${p.nombre} / ${l.numero} sin destino`);
    if (!d.circular && d.sitios.length > 1) { dudosos++; console.log(`  dos sentidos: ${l.numero} ${p.nombre} ${p.detalle}: ${d.sitios.join(" o ")}`); }
  }
  console.log(`  ${total} combinaciones, ${dudosos} con dos destinos`);
  assert.ok(dudosos / total < 0.03);
});

test("las paradas siguientes excluyen la actual", () => {
  const s = siguientesParadas(ix, "000599", linea("1"));
  assert.equal(s.at(-1)?.nombre, "Hospital Clínico");
  assert.ok(!s.some((p) => p.codigo === "000599"));
});

test("el texto de cada línea contrasta de sobra con su color", () => {
  for (const l of red.lineas) assert.ok(contraste(l.fondo, l.texto) >= 4, `${l.numero} ${l.fondo}`);
});

test("elige la más cercana, salta la vacía y no baila con el GPS", () => {
  const cercanas = masCercanas(red.paradas, { lat: 42.8782, lon: -8.5448 }, 6);
  assert.equal(cercanas[0].codigo, "000599");
  const [a, b] = cercanas;
  const bus = [{ linea: "000001", minutos: 3 }];
  assert.equal(elegirParada(cercanas, { [a.codigo]: bus, [b.codigo]: bus })?.codigo, a.codigo);
  assert.equal(elegirParada(cercanas, { [a.codigo]: [], [b.codigo]: bus })?.codigo, b.codigo);
  assert.equal(elegirParada(cercanas, { [a.codigo]: bus, [b.codigo]: bus }, b.codigo)?.codigo, b.codigo);
  assert.equal(elegirParada(cercanas, {})?.codigo, a.codigo);
  assert.equal(minutosAndando(150), 4);
});

test("los tiempos se ordenan y los de otra empresa se descartan", () => {
  const t = (codigoLinea: string, minutos: number, esEmpresaPropia = true) =>
    ({ codigoParada: "000599", codigoLinea, minutos, esEmpresaPropia });
  assert.deepEqual(leerTiempos(["000599"], [t("000001", 9), t("000003", -1), t("000009", 1, false)]), {
    "000599": [{ linea: "000003", minutos: 0 }, { linea: "000001", minutos: 9 }] });
});

const juntar = async (r: Response) => {
  const todo: number[] = [];
  for await (const m of muestrasDe(r)) todo.push(...m);
  return todo;
};
const enTrozos = (trozos: Uint8Array[], tipo: string) =>
  new Response(new ReadableStream({ start(c) { trozos.forEach((t) => c.enqueue(t)); c.close(); } }), {
    headers: { "content-type": tipo } });

test("la voz llega bien aunque los trozos corten una muestra o un evento por la mitad", async () => {
  const pcm = new Uint8Array(new Int16Array([0, 16384, -16384, -32768]).buffer);
  const esperado = [0, 0.5, -0.5, -1];
  assert.deepEqual(await juntar(enTrozos([pcm.slice(0, 3), pcm.slice(3, 4), pcm.slice(4)], "audio/pcm;rate=24000")), esperado);
  const evento = (b: Uint8Array) => `event: step.delta\ndata: ${JSON.stringify({ event_type: "step.delta", delta: { type: "audio", data: btoa(String.fromCharCode(...b)) } })}\n\n`;
  const flujo = new TextEncoder().encode(evento(pcm.slice(0, 5)) + evento(pcm.slice(5)) + "data: [DONE]\n\n");
  assert.deepEqual(await juntar(enTrozos([flujo.slice(0, 40), flujo.slice(40)], "text/event-stream")), esperado);
});

test("cada clave va solo a su servicio y nunca en la dirección", () => {
  const [gemini, g] = peticionVoz("AIza-prueba", "Hola", "es");
  const [router, o] = peticionVoz("sk-or-v1-prueba", "Hola", "gl");
  assert.equal(new URL(gemini).host, "generativelanguage.googleapis.com");
  assert.equal(new URL(router).host, "openrouter.ai");
  assert.ok(!gemini.includes("prueba") && !router.includes("prueba"));
  assert.ok(!String(g.body).includes("AIza") && !String(o.body).includes("sk-or-"));
});

test("distingue una clave mala de una sin saldo", () => {
  assert.equal(motivoDe(400, '{"error":{"message":"API key not valid."}}'), "clave");
  assert.equal(motivoDe(401, ""), "clave");
  assert.equal(motivoDe(402, ""), "saldo");
  assert.equal(motivoDe(429, ""), "saldo");
  assert.equal(motivoDe(500, ""), "otro");
});
