# Autobús Santiago

Los próximos autobuses de la parada más cercana, en Santiago de Compostela, para personas mayores
y con baja visión. Se abre y ya está: no hay que escribir ni elegir nada.

**Pruébala: https://buses.aiz.es**

<p>
  <img src="docs/autobus-santiago-parada.png" width="300" alt="Próximos autobuses en Praza de Galicia: número de línea, minutos y destino en letra muy grande">
  <img src="docs/autobus-santiago-linea.png" width="300" alt="Una línea y las paradas que le quedan por delante">
</p>

> Web no oficial. No está desarrollada por Tussa, Monbus ni el Concello de Santiago de Compostela. Los datos
> se obtienen en tiempo real de las mismas fuentes que usa la app oficial STELA Bus, que debe tomarse siempre
> como la fuente oficial.

## Decisiones

- **Una pantalla, una pregunta.** Qué autobús viene y cuánto falta. Lo demás está a un toque, abajo.
- **Tamaños en `cqi`, no en `px` ni `rem`.** Con la letra del navegador ampliada nada se desborda.
- **El color solo significa línea.** El resto es blanco y negro (o al revés si el móvil está en oscuro).
- **Nunca un dato viejo.** Si no hay tiempos de hace menos de un minuto, se dice que no hay conexión.
- **Sin horarios teóricos.** La API de horarios no recoge los servicios especiales (24, 25 y 31 de diciembre),
  así que anunciaría autobuses que no existen.
- **La ubicación no sale del móvil.** La parada se calcula en el teléfono; al servidor solo va su código.
- **El número es el del rótulo del autobús** (`3`), no el del plano (`L3`). Se cambia en `src/lib/red.ts`.

## Datos

Las mismas fuentes públicas que usa `bus.stela.gal`. No están documentadas y pueden cambiar sin aviso.

| Ruta propia | Origen | Caché en la CDN |
|---|---|---|
| `/api/red` | `red.json` (líneas, paradas, recorridos) | 1 hora; si falla, `src/data/red.json` |
| `/api/tiempos?paradas=000409,000410` | `tiempo-real.php?ruta=paradas` | 10 segundos |

La API no dice hacia dónde va cada autobús: se deduce del recorrido en `src/lib/destino.ts`. En las paradas
donde una línea pasa en los dos sentidos se muestran los dos destinos.

## Comandos

Hace falta Node 24 o posterior. No hacen falta claves ni variables de entorno.

```sh
npm install
npm run dev
npm test        # lógica de paradas y destinos contra la red real
npm run red     # regenera la copia de respaldo de la red
```

`/?parada=000409` fija una parada, sin usar la ubicación.

## Voz

«Escuchar» usa la voz del móvil. En «Ayuda» se puede pegar una clave de Gemini o de OpenRouter para que lea con
una voz más natural (`gemini-3.8-flash-lite-tts`). La clave se guarda en el `localStorage` de ese móvil y las
peticiones salen de él directamente al servicio elegido: ni el repositorio ni el servidor la ven. Si falla o
tarda más de 6 segundos, lee la voz del móvil.

## Alexa

`/api/alexa` atiende una skill privada que lee los próximos autobuses de unas paradas fijas. Está apagada mientras
no existan estas dos variables de entorno:

- `ALEXA_SKILL_ID`: identificador de la skill. Solo se responde a esa, y con la firma de Amazon comprobada.
- `ALEXA_PARADAS`: códigos de parada separados por comas, por ejemplo `000409,000410`.

El modelo de voz está en `alexa/es-ES.json`.

## Licencia

Código: [MIT](LICENSE). Las cifras son de Overpass, con licencia [OFL](src/app/cifras-OFL.txt). Los datos de
líneas y paradas (`src/data/red.json`) son del servicio de transporte urbano de Santiago y no entran en la
licencia de este repositorio.
