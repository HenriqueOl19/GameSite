import type { Metadata } from "next";
import { preconnect } from "react-dom";
import { Atkinson_Hyperlegible, Pixelify_Sans } from "next/font/google";
import { AccountSync } from "@/components/AccountSync";
import { LoginErrorToast } from "@/components/LoginErrorToast";
import { CompareBar } from "@/components/CompareBar";
import { Suspense } from "react";
import { Header } from "@/components/Header";
import { SaveToast } from "@/components/SaveToast";
import { SiteFooter } from "@/components/SiteFooter";
import { BadgeToast } from "@/components/conquistas/BadgeToast";
import { ScrollToTop } from "@/components/ScrollToTop";
import { WishlistDealsBanner } from "@/components/WishlistDeals";
import { ConsolesCookieSync } from "@/components/plataformas/ConsolesCookieSync";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

/** Texto: feita para ler bem, inclusive números (a fonte pixel confunde 5, 6 e 8). */
const atkinson = Atkinson_Hyperlegible({
  variable: "--font-atkinson",
  subsets: ["latin"],
  weight: ["400", "700"],
});

/** Fonte em pixel legível em tamanho grande: menu de pausa e nomes de jogos em destaque. */
const pixelify = Pixelify_Sans({
  variable: "--font-pixelify",
  subsets: ["latin"],
  weight: ["500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: "SavePoint: jogos em alta, lançamentos, promoções e jogos parecidos",
  description:
    "Descubra os jogos em alta, os lançamentos e as promoções da semana, veja quanto tempo leva para zerar e encontre jogos parecidos com os que você curte.",
  // Google Search Console: valor da meta tag de verificação (variável na Vercel).
  ...(process.env.GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } } : {}),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // Quase toda página mostra capas do IGDB: abrir a conexão já no começo poupa uns 300 ms.
  preconnect("https://images.igdb.com");
  return (
    <html lang="pt-BR" className={`${atkinson.variable} ${pixelify.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col overflow-x-clip text-zinc-100">
        {/* useSearchParams pede um Suspense para não tirar as páginas estáticas do build. */}
        <Suspense fallback={null}>
          <ScrollToTop />
        </Suspense>
        <Header />
        <ConsolesCookieSync />
        <WishlistDealsBanner />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16">{children}</main>
        <SiteFooter />
        <CompareBar />
        <AccountSync />
        <LoginErrorToast />
        <SaveToast />
        <BadgeToast />
      </body>
    </html>
  );
}
