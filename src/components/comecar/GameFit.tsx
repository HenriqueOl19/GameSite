"use client";

import Link from "next/link";
import { useGosto } from "@/lib/browser/gosto";
import { useMyPlatforms } from "@/lib/browser/plataformas";
import { gameFit, type FitGame } from "@/lib/perfil/combina";
import { EMPTY_GOSTO } from "@/lib/perfil/gosto";

const TITLE = { combina: "Combina com você", "talvez-nao": "Pode não ser para você" } as const;

/** "Combina com você?": o jogo comparado com os consoles e o gosto da pessoa. */
export function GameFit(game: FitGame) {
  const gosto = useGosto();
  const platforms = useMyPlatforms();
  if (gosto === null || platforms === null) return null;
  const fit = gameFit(game, gosto ?? EMPTY_GOSTO, platforms);
  if (fit.reasons.length === 0) return null;
  const title = fit.verdict ? TITLE[fit.verdict] : "Para você";
  const good = fit.verdict !== "talvez-nao";
  return (
    <section aria-label={title} className={`mb-4 border-l-4 py-1 pl-4 ${good ? "border-emerald-400" : "border-rose-400"}`}>
      <p className={`font-menu text-lg font-semibold ${good ? "text-emerald-300" : "text-rose-300"}`}>{title}</p>
      <ul className="mt-1 space-y-0.5 text-sm text-zinc-300">
        {fit.reasons.map((r) => (
          <li key={r.text} className="flex gap-2">
            <span aria-hidden="true" className={r.tone === "bom" ? "text-emerald-300" : "text-rose-300"}>
              {r.tone === "bom" ? "✓" : "✕"}
            </span>
            {r.text}
          </li>
        ))}
      </ul>
      <Link href="/comecar" className="mt-1 inline-block text-xs text-zinc-500 hover:text-zinc-300">
        Ajustar meu gosto
      </Link>
    </section>
  );
}
