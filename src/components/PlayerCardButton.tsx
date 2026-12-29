"use client";

import type { ListItem } from "@/lib/browser/lista";
import { cardQuery } from "@/lib/cartao";
import { ShareImageButton } from "./ShareImageButton";

/** "Meu cartão": abre a prévia do cartão de jogador para compartilhar ou baixar. */
export function PlayerCardButton({ items }: { items: ListItem[] }) {
  return (
    <ShareImageButton
      label="Meu cartão"
      icon={
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 text-cyan-300" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="3" width="16" height="18" rx="1" />
          <path d="M8 8h8M8 12h5M8 16h3" />
        </svg>
      }
      title="Seu cartão de jogador"
      subtitle="Para postar no Instagram, no WhatsApp ou onde quiser."
      src={`/api/og/cartao?${cardQuery(items)}`}
      fileName="meu-save-savepoint.png"
      alt="Prévia do seu cartão de jogador"
      shareTitle="Meu save no SavePoint"
    />
  );
}
