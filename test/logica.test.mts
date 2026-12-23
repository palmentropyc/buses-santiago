import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { elegirParada, masCercanas, minutosAndando } from "../src/lib/cerca.ts";
import { contraste } from "../src/lib/color.ts";
import { destinos, indexar, siguientesParadas } from "../src/lib/destino.ts";
import { partirNombre } from "../src/lib/nombres.ts";
import { leerTiempos } from "../src/lib/stela.ts";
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
