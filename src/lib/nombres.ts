const ABREVIATURAS: [RegExp, string][] = [
  [/\bAvda\.\s*/g, "Avenida "],
  [/\bavda\.\s*/g, "avenida "],
  [/\bPza\.\s*/g, "Praza "],
  [/\bpza\.\s*/g, "praza "],
  [/\bSta\.\s*/g, "Santa "],
  [/\bSto\.\s*/g, "Santo "],
  [/\bRep\.\s*/g, "República "],
  [/\bUrb\.\s*/g, "Urbanización "],
  [/\brot\.\s*/g, "rotonda "],
  [/\bfac\.\s*/g, "facultade "],
  [/\b(?:st|dir)\.\s*/g, "sentido "],
  [/\bfr\.\s*/g, "fronte ao "],
  [/\bEst\. Intermodal\b/g, "Estación"],
  [/\bE\. Intermodal\b/g, "Estación"],
  [/\bCC?\. Comercial\b/g, "Centro Comercial"],
  [/\bc\.\s*/g, "cruce "],
  [/\bnº\s*/g, ""],
];

const espacios = (s: string) => s.replace(/\s+/g, " ").trim();
const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Separa "San Clemente (IES Rosalía de Castro)" en nombre y detalle, sin abreviaturas. */
export function partirNombre(original: string): { nombre: string; detalle: string } {
  let s = original;
  for (const [de, a] of ABREVIATURAS) s = s.replace(de, a);
  s = espacios(s).replace(/ T$/, "");
  if (s === "AEROPORTO") s = "Aeroporto";

  const conParentesis = /^(.+?)\s*\((.+)\)\s*(\d*)$/.exec(s);
  if (conParentesis) {
    const [, nombre, detalle, numero] = conParentesis;
    return { nombre: espacios(`${nombre} ${numero}`), detalle: mayuscula(espacios(detalle)) };
  }
  const conGuion = /^(.{6,}?) - (.+)$/.exec(s);
  if (conGuion) return { nombre: conGuion[1], detalle: mayuscula(conGuion[2]) };
  return { nombre: s, detalle: "" };
}

const DESTINOS: [RegExp, string][] = [
  [/^Pol\. C(osta|\.) (Vella|Vieja)$/i, "Costa Vella"],
  [/^Polígono (do|Industrial) Tambre$/i, "Polígono do Tambre"],
  [/^Tambre$/i, "Polígono do Tambre"],
  [/^H[óo]rreo\b.*$/i, "Estación"],
  [/^Aeropuerto$/i, "Aeroporto"],
  [/^Os Tilos$/i, "Os Tilos"],
  [/^Rocha Vella$/i, "Rocha Vella"],
  [/^Rocha$/i, "A Rocha"],
  [/^Bargo$/i, "O Bargo"],
  [/^Miramontes$/i, "O Bargo"],
  [/^Cancelas$/i, "As Cancelas"],
  [/^Cami[ñn]o (dos )?Vilares$/i, "Camiño dos Vilares"],
  [/^C\. Vilares$/i, "Camiño dos Vilares"],
  [/^Vilares Tanatorio$/i, "Tanatorio"],
  [/^hospital (Cl[íi]nico|Provincial)$/i, "Hospital $1"],
  [/^Puerto de Conxo$/i, "Porto de Conxo"],
  [/^Sta\. /i, "Santa "],
  [/^S\. L[áa]zaro$/i, "San Lázaro"],
  [/^S\. Marcos$/i, "San Marcos"],
];

/** Nombre de sitio que reconoce una persona, a partir de un segmento del nombre oficial. */
export function normalizarSegmento(segmento: string): string {
  const s = espacios(segmento);
  for (const [de, a] of DESTINOS) if (de.test(s)) return s.replace(de, a);
  return s;
}
