import { formatCount } from "@/lib/catalog/detalhes";
import { ratingTone, type RatingTone } from "@/lib/catalog/rating";
import type { RatingScore, Ratings } from "@/lib/catalog/types";

const TONE_TEXT: Record<RatingTone, string> = {
  high: "bg-emerald-600 text-white",
  mid: "bg-amber-500 text-zinc-950",
  low: "bg-rose-600 text-white",
};

function Pill({ label, value, unit }: { label: string; value: RatingScore; unit: [string, string] }) {
  const tone = ratingTone(value.score) ?? "low";
  return (
    <li className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 py-1 pl-1 pr-3 text-xs text-zinc-300">
      <span data-tone={tone} className={`rounded-full px-2 py-0.5 text-sm font-bold ${TONE_TEXT[tone]}`}>
        {value.score}
      </span>
      <span className="font-semibold text-zinc-100">{label}</span>
      <span className="text-zinc-400">{`${formatCount(value.count)} ${value.count === 1 ? unit[0] : unit[1]}`}</span>
    </li>
  );
}

/** Nota da crítica e nota dos jogadores, cada uma com a quantidade de avaliações. */
export function RatingPills({ ratings }: { ratings: Ratings }) {
  if (!ratings.critics && !ratings.players) return null;
  return (
    <ul className="mt-3 flex flex-wrap gap-2" aria-label="Notas">
      {ratings.critics && <Pill label="Crítica" value={ratings.critics} unit={["análise", "análises"]} />}
      {ratings.players && <Pill label="Jogadores" value={ratings.players} unit={["avaliação", "avaliações"]} />}
    </ul>
  );
}
