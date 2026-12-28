import Link from "next/link";
import type { ReactNode } from "react";
import { formatCount } from "@/lib/catalog/detalhes";
import { ratingTone, type RatingTone } from "@/lib/catalog/rating";
import type { RatingScore, Ratings } from "@/lib/catalog/types";

const TONE_TEXT: Record<RatingTone, string> = {
  high: "bg-emerald-700 text-white",
  mid: "bg-amber-500 text-zinc-950",
  low: "bg-rose-600 text-white",
};

function Pill({ label, value, unit, href }: { label: string; value: RatingScore; unit: [string, string]; href?: string }) {
  const tone = ratingTone(value.score) ?? "low";
  const content = (
    <>
      <span data-tone={tone} className={`rounded-full px-2 py-0.5 text-sm font-bold ${TONE_TEXT[tone]}`}>
        {value.score}
      </span>
      <span className="font-semibold text-zinc-100">{label}</span>
      <span className="text-zinc-400">{`${formatCount(value.count)} ${value.count === 1 ? unit[0] : unit[1]}`}</span>
      {href && (
        <svg viewBox="0 0 20 20" aria-hidden="true" className="h-3.5 w-3.5 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-cyan-300" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="m8 5 5 5-5 5" />
        </svg>
      )}
    </>
  );
  const pill = "flex items-center gap-2 pixel-corners border border-white/10 bg-white/5 py-1 pl-1 pr-3 text-xs text-zinc-300";
  return (
    <li>
      {href ? (
        <Link
          href={href}
          className={`group ${pill} transition-colors hover:border-violet-400/60 hover:bg-violet-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300`}
        >
          {content}
        </Link>
      ) : (
        <span className={pill}>{content}</span>
      )}
    </li>
  );
}

/** Nota da crítica e nota dos jogadores; com links, cada uma leva à sua página. */
export function RatingPills({ ratings, links, extra }: { ratings: Ratings; links?: { critics: string; players: string }; extra?: ReactNode }) {
  if (!ratings.critics && !ratings.players && !extra) return null;
  return (
    <ul className="mt-3 flex flex-wrap gap-2" aria-label="Notas">
      {ratings.critics && <Pill label="Crítica" value={ratings.critics} unit={["análise", "análises"]} href={links?.critics} />}
      {ratings.players && <Pill label="Jogadores" value={ratings.players} unit={["avaliação", "avaliações"]} href={links?.players} />}
      {extra}
    </ul>
  );
}
