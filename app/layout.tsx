import type { Metadata } from "next";
import { Archivo, Bungee, DM_Mono } from "next/font/google";
import { Cabecera } from "@/components/Cabecera";
import { Cinta } from "@/components/Cinta";
import { ProveedorBilletera } from "@/components/ProveedorBilletera";
import "./globals.css";

// Type pairing taken from predictfully.app: a chunky display face, Archivo for text, DM Mono for numbers.
const bungee = Bungee({ variable: "--font-bungee", subsets: ["latin"], weight: "400" });
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"] });
const dmMono = DM_Mono({ variable: "--font-dm-mono", subsets: ["latin"], weight: ["400", "500"] });

const TITULO = "Bola 8 — Adivina qué pasa en Venezuela, Colombia y Argentina";
const DESCRIPCION =
  "Elige el mercado, adivina y cobra: Venezuela, Colombia y Argentina en un mapa, sobre Solana (pm-AMM, devnet, dinero de prueba).";

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRIPCION,
  openGraph: {
    title: TITULO,
    description: DESCRIPCION,
    locale: "es_LA",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${bungee.variable} ${archivo.variable} ${dmMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-ice text-ink">
        <ProveedorBilletera>
          <Cabecera />
          <Cinta />
          {children}
        </ProveedorBilletera>
      </body>
    </html>
  );
}
