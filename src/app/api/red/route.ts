import { connection } from "next/server";
import respaldo from "@/data/red.json";
import { compactarRed, URL_RED } from "@/lib/red.ts";

export async function GET() {
  await connection();
  try {
    const r = await fetch(URL_RED, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`STELA red: ${r.status}`);
    return Response.json(compactarRed(await r.json()), {
      headers: {
        "Vercel-CDN-Cache-Control": "max-age=3600, stale-while-revalidate=86400",
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    console.error(error);
    return Response.json(respaldo, {
      headers: { "Vercel-CDN-Cache-Control": "max-age=60", "Cache-Control": "no-cache" },
    });
  }
}
