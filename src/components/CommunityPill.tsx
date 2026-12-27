"use client";

import { useReviewSummary } from "@/lib/browser/avaliacoesResumo";

/** "★ 4,3 Comunidade · N avaliações" ao lado das notas; leva à seção de avaliações. Some sem avaliações. */
export function CommunityPill({ slug }: { slug: string }) {
  const summary = useReviewSummary(slug);
  if (!summary || summary.count === 0 || summary.average === null) return null;
  const value = summary.average.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return (
    <li>
      <a
        href="#avaliacoes"
        className="group flex items-center gap-2 pixel-corners border border-white/10 bg-white/5 py-1 pl-1 pr-3 text-xs text-zinc-300 transition-colors hover:border-violet-400/60 hover:bg-violet-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
      >
        <span className="flex items-center gap-1 rounded-full bg-amber-300 px-2 py-0.5 text-sm font-bold text-zinc-950">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5" fill="currentColor">
            <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
          </svg>
          {value}
        </span>
        <span className="font-semibold text-zinc-100">Comunidade</span>
        <span className="text-zinc-400">
          {summary.count} {summary.count === 1 ? "avaliação" : "avaliações"}
        </span>
      </a>
    </li>
  );
}
