// Regenera la copia de respaldo de la red: npm run red
import { writeFile } from "node:fs/promises";
import { compactarRed, URL_RED } from "../src/lib/red.ts";

const r = await fetch(URL_RED);
if (!r.ok) throw new Error(`STELA red: ${r.status}`);
const red = compactarRed(await r.json());
await writeFile(new URL("../src/data/red.json", import.meta.url), JSON.stringify(red));
console.log(`${red.paradas.length} paradas, ${red.trayectos.length} trayectos`);
