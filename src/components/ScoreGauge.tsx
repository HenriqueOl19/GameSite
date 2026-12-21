import { formatCount } from "@/lib/catalog/detalhes";
import { ratingVerdict } from "@/lib/catalog/notas";
import { ratingTone, type RatingTone } from "@/lib/catalog/rating";
import type { RatingScore } from "@/lib/catalog/types";

const STROKE: Record<RatingTone, string> = { high: "#10b981", mid: "#f59e0b", low: "#f43f5e" };
const GLOW: Record<RatingTone, string> = {
  high: "from-emerald-500/20",
  mid: "from-amber-500/20",
  low: "from-rose-500/20",
};

const R = 52;
const C = 2 * Math.PI * R;

/** Anel com a nota (0–100) no meio, o veredito e quantas avaliações formam a nota. */
export function ScoreGauge({ label, value, unit }: { label: string; value: RatingScore | null; unit: [string, string] }) {
  const tone = value ? (ratingTone(value.score) ?? "low") : null;
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b ${tone ? GLOW[tone] : "from-white/5"} to-zinc-900/60 p-6 text-center`}
    >
      <p className="text-sm font-bold uppercase tracking-wider text-zinc-300">{label}</p>
      <div className="relative mx-auto mt-4 h-40 w-40">
        <svg
          viewBox="0 0 120 120"
          role="img"
          aria-label={value ? `${label}: ${value.score} de 100` : `${label}: sem nota`}
          className="h-full w-full -rotate-90"
        >
          <circle cx="60" cy="60" r={R} fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth="10" />
          {value && tone && (
            <circle
              cx="60"
              cy="60"
              r={R}
              fill="none"
              stroke={STROKE[tone]}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - value.score / 100)}
            />
          )}
        </svg>
        <span aria-hidden="true" className="absolute inset-0 grid place-items-center">
          <span className="font-display text-5xl font-bold text-white">{value ? value.score : "—"}</span>
        </span>
      </div>
      {value ? (
        <>
          <p className="mt-3 font-display text-xl font-bold text-white">{ratingVerdict(value.score)}</p>
          <p className="mt-1 text-sm text-zinc-400">{`${formatCount(value.count)} ${value.count === 1 ? unit[0] : unit[1]}`}</p>
        </>
      ) : (
        <p className="mt-3 text-zinc-400">Ainda sem nota</p>
      )}
    </div>
  );
}
