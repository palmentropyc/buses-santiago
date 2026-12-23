import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import localFont from "next/font/local";
import { ServiceWorker } from "@/components/ServiceWorker.tsx";
import "./globals.css";

// Diseñada por el Braille Institute para personas con baja visión.
const letra = Atkinson_Hyperlegible_Next({ subsets: ["latin"], variable: "--letra", display: "swap" });

// El 0 de Atkinson lleva una barra: con mala vista, "10" parece "18". Las cifras son de Overpass.
const cifras = localFont({
  src: "./cifras.woff2",
  weight: "100 900",
  variable: "--cifras",
  display: "swap",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+30-39" }],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://buses.aiz.es"),
  title: "Autobús Santiago",
  description: "Los próximos autobuses de tu parada en Santiago de Compostela, en grande y sin escribir nada.",
  appleWebApp: { capable: true, title: "Autobús", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${letra.variable} ${cifras.variable}`} suppressHydrationWarning>
      <body>
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
