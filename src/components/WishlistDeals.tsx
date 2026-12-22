"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useWishlistDeals } from "@/lib/browser/promocoesDesejos";

const DISMISS_KEY = "gamesite:aviso-desejos";

function readDismissed(): string | null {
  try {
    return sessionStorage.getItem(DISMISS_KEY);
  } catch {
    return null;
  }
}

function bannerText(reasons: ("promo" | "alvo")[]): string {
  const n = reasons.length;
  if (reasons.every((r) => r === "promo")) {
    return n === 1 ? "1 jogo da sua lista de desejos está em promoção." : `${n} jogos da sua lista de desejos estão em promoção.`;
  }
  if (reasons.every((r) => r === "alvo")) {
    return n === 1 ? "1 jogo da sua lista de desejos chegou ao seu preço-alvo." : `${n} jogos da sua lista de desejos chegaram ao seu preço-alvo.`;
  }
  return `${n} jogos da sua lista de desejos estão em promoção ou no seu preço-alvo.`;
}

/** Faixa abaixo do cabeçalho quando jogos da lista de desejos estão em promoção. */
export function WishlistDealsBanner() {
  const deals = useWishlistDeals();
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState<string | null>(readDismissed);
  if (!deals || pathname === "/minha-lista") return null;
  const slugs = Object.keys(deals).sort();
  const signature = slugs.join(",");
  // Fechado vale até mudar o conjunto de jogos em promoção.
  if (slugs.length === 0 || dismissed === signature) return null;
  const close = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, signature);
    } catch {
      // sem sessionStorage: some só nesta tela
    }
    setDismissed(signature);
  };
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-3">
      <div
        role="status"
        className="flex items-center gap-3 rounded-2xl border border-rose-300/30 bg-gradient-to-r from-rose-500/20 via-pink-500/10 to-transparent px-4 py-2.5 text-sm text-rose-50"
      >
        <span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-rose-400/20 text-xs font-black text-rose-200">
          %
        </span>
        <p className="min-w-0 flex-1">{bannerText(Object.values(deals).map((a) => a.reason))}</p>
        <Link
          href="/minha-lista#lista-desejo"
          aria-label="Ver promoções da lista de desejos"
          className="shrink-0 rounded-full bg-rose-400/20 px-3 py-1 text-xs font-bold text-white hover:bg-rose-400/30 focus-visible:outline-2 focus-visible:outline-cyan-300"
        >
          Ver
        </Link>
        <button
          type="button"
          onClick={close}
          aria-label="Fechar aviso"
          className="shrink-0 rounded-full p-1 text-rose-200 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}

/** Selo "%" no link Minha lista do menu. */
export function WishlistDealBadge() {
  const deals = useWishlistDeals();
  const n = deals ? Object.keys(deals).length : 0;
  if (n === 0) return null;
  return (
    <>
      <span aria-hidden="true" className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[11px] font-black leading-none text-white">
        %
      </span>
      <span className="sr-only">, {n} em promoção</span>
    </>
  );
}
