import type { Metadata } from "next";
import { Bricolage_Grotesque, Pixelify_Sans, Silkscreen } from "next/font/google";
import { AccountSync } from "@/components/AccountSync";
import { LoginErrorToast } from "@/components/LoginErrorToast";
import { CompareBar } from "@/components/CompareBar";
import Link from "next/link";
import { Suspense } from "react";
import { Header } from "@/components/Header";
import { SaveToast } from "@/components/SaveToast";
import { BadgeToast } from "@/components/conquistas/BadgeToast";
import { ScrollToTop } from "@/components/ScrollToTop";
import { WishlistDealsBanner } from "@/components/WishlistDeals";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

/** Fonte em pixel: só para rótulos e títulos de fileira. */
const silkscreen = Silkscreen({
  variable: "--font-silkscreen",
  subsets: ["latin"],
  weight: "400",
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
  return (
    <html lang="pt-BR" className={`${bricolage.variable} ${silkscreen.variable} ${pixelify.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col overflow-x-clip text-zinc-100">
        {/* useSearchParams pede um Suspense para não tirar as páginas estáticas do build. */}
        <Suspense fallback={null}>
          <ScrollToTop />
        </Suspense>
        <Header />
        <WishlistDealsBanner />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16">{children}</main>
        <footer className="border-t border-white/5 py-6 text-center text-xs text-zinc-500">
          Dados de jogos fornecidos pelo{" "}
          <a href="https://www.igdb.com" className="underline hover:text-zinc-300" target="_blank" rel="noreferrer">
            IGDB
          </a>
          .{" "}·{" "}
          <Link href="/privacidade" className="underline hover:text-zinc-300">
            Privacidade
          </Link>
        </footer>
        <CompareBar />
        <AccountSync />
        <LoginErrorToast />
        <SaveToast />
        <BadgeToast />
      </body>
    </html>
  );
}
