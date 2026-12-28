import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { store } from "@/config/store";
import "./globals.css";

export const metadata: Metadata = {
  title: store.name,
  description: `Estou me mudando e vendendo meus móveis e objetos${store.city ? ` em ${store.city}` : ""}.`,
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={GeistSans.variable}>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
