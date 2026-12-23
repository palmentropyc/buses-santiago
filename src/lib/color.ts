function luminancia(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/**
 * El texto oficial no siempre contrasta (blanco sobre verde claro). Se usa blanco si llega a 4:1,
 * de sobra para cifras tan grandes, y si no negro: sobre rojo el negro cumple la norma pero se lee peor.
 */
export function textoLegible(fondo: string): string {
  return contraste(fondo, "#ffffff") >= 4 ? "#ffffff" : "#000000";
}
