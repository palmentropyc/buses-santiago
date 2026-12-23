import type { Metadata } from "next";
import Link from "next/link";
import { ConfigurarVoz } from "@/components/ConfigurarVoz.tsx";
import { TELEFONO } from "@/lib/textos.ts";

export const metadata: Metadata = { title: "Ayuda. Autobús Santiago" };

export default function Ayuda() {
  return (
    <main className="ayuda">
      <h1>Ayuda</h1>
      <p><Link href="/">Volver a los autobuses</Link></p>

      <h2>Ponerla en el iPhone como una app</h2>
      <ol>
        <li>Abre esta web en Safari.</li>
        <li>Toca el botón de compartir, el cuadrado con una flecha hacia arriba.</li>
        <li>Elige «Añadir a pantalla de inicio» y toca «Añadir».</li>
      </ol>

      <h2>Que encuentre la parada sola</h2>
      <ol>
        <li>En Ajustes, entra en Privacidad y seguridad, y después en Localización.</li>
        <li>Toca «Sitios web de Safari». Marca «Al usar la app» y activa «Ubicación exacta».</li>
        <li>Para que no pregunte cada vez: Ajustes, Apps, Safari, Ubicación, y marca «Permitir».</li>
      </ol>

      <h2>Una voz más natural</h2>
      <p>
        «Escuchar» usa la voz del móvil. Con una clave de Gemini o de OpenRouter lee con una voz mucho más clara.
        Si la clave falla o no hay conexión, vuelve sola a la voz del móvil.
      </p>
      <p>
        Si la web está en la pantalla de inicio, ábrela desde ahí para poner la clave: Safari y la app guardan
        sus datos por separado.
      </p>
      <ConfigurarVoz />
      <p>
        La clave se guarda solo en este móvil. Al escuchar, el nombre de la parada y sus autobuses se envían a
        Google o a OpenRouter para convertirlos en voz.
      </p>

      <h2>Hablar con una persona</h2>
      <p>
        Teléfono de atención de Stela Bus: <a href={`tel:${TELEFONO.replaceAll(" ", "")}`}>{TELEFONO}</a>.
      </p>

      <h2>De dónde salen los datos</h2>
      <p>
        Esta web no está hecha por Tussa ni por el Concello de Santiago de Compostela. Los datos se obtienen en
        tiempo real de las mismas fuentes que utiliza la app oficial STELA Bus, que debe tomarse siempre como la
        fuente oficial.
      </p>
      <p lang="gl">
        Esta web non está desenvolvida por Tussa nin polo Concello de Santiago de Compostela. Os datos extráense en
        tempo real das mesmas fontes que utiliza a app oficial STELA Bus, que deberá tomarse sempre como a fonte
        oficial e prevalente desta información.
      </p>

      <h2>Tu ubicación</h2>
      <p>Dónde estás no sale del móvil. La parada más cercana se calcula en el propio teléfono y no se guarda dónde estás.</p>
    </main>
  );
}
