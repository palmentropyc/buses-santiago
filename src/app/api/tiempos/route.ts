import { pedirTiempos } from "@/lib/stela.ts";

const MAXIMO = 8;

export async function GET(request: Request) {
  const codigos = [...new Set((new URL(request.url).searchParams.get("paradas") ?? "").split(","))].sort();
  if (codigos.length > MAXIMO || !codigos.every((c) => /^\d{6}$/.test(c))) {
    return Response.json({ error: "paradas no válidas" }, { status: 400 });
  }
  try {
    return Response.json(await pedirTiempos(codigos), {
      headers: {
        // La CDN reparte la misma respuesta durante 10 s: STELA recibe una petición, no una por persona.
        "Vercel-CDN-Cache-Control": "max-age=10",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "sin datos" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
