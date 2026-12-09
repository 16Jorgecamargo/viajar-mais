import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { sans, serif } from "./fonts";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Viajar+ | Hospedagens e experiências no Paraná",
    template: "%s | Viajar+",
  },
  description: "Hospedagens, experiências e roteiros nos 399 municípios do Paraná, em um só lugar.",
  icons: { icon: "/assets/images/favicon.png" },
};

export const viewport: Viewport = {
  themeColor: "#06281f",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${serif.variable} ${sans.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
