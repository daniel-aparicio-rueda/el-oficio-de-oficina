import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "El Oficio de Oficina — Redacción institucional con IA",
    template: "%s | El Oficio de Oficina",
  },
  description:
    "LYRA aprende cómo redacta tu institución y automatiza documentos con precisión administrativa, memoria organizacional y coherencia institucional.",
  keywords: [
    "oficio institucional",
    "redacción administrativa",
    "inteligencia artificial",
    "gestión documental",
    "LYRA",
    "automatización",
  ],
  authors: [{ name: "El Oficio de Oficina" }],
  creator: "El Oficio de Oficina",
  openGraph: {
    type: "website",
    locale: "es_MX",
    url: "https://eloficiodeoficina.com",
    title: "El Oficio de Oficina — Redacción institucional con IA",
    description:
      "Tus oficios ya no empiezan desde cero. LYRA automatiza documentos institucionales con precisión.",
    siteName: "El Oficio de Oficina",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "El Oficio de Oficina",
    description: "Redacción institucional automatizada con IA",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={inter.variable} suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
