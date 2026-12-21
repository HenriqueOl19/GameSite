import { formatCount } from "@/lib/catalog/detalhes";
import { ratingVerdict } from "@/lib/catalog/notas";
import { ratingTone, type RatingTone } from "@/lib/catalog/rating";
import type { RatingScore } from "@/lib/catalog/types";

const STROKE: Record<RatingTone, string> = { high: "#10b981", mid: "#f59e0b", low: "#f43f5e" };
const GLOW: Record<RatingTone, string> = { high: "bg-emerald-500/25", mid: "bg-amber-500/25", low: "bg-rose-500/25" };

// Arco de 270° aberto embaixo (de 135° a 45°, no sentido horário), raio 48, centro (60, 60).
const ARC = "M 26.06 93.94 A 48 48 0 1 1 93.94 93.94";

/** Medidor em arco com a nota (0–100), o veredito e quantas avaliações formam a nota. */
export function ScoreGauge({ label, value, unit }: { label: string; value: RatingScore | null; unit: [string, string] }) {
  const tone = value ? (ratingTone(value.score) ?? "low") : null;
  return (
    <div className="relative flex flex-col items-center">
      {tone && <div aria-hidden="true" className={`absolute top-6 h-40 w-40 rounded-full blur-3xl ${GLOW[tone]}`} />}
      <div className="relative h-52 w-52">
        <svg viewBox="0 0 120 120" role="img" aria-label={value ? `${label}: ${value.score} de 100` : `${label}: sem nota`} className="h-full w-full">
          <path data-arc d={ARC} fill="none" stroke="rgb(255 255 255 / 0.1)" strokeWidth="8" strokeLinecap="round" />
          <path
            data-arc
            d={ARC}
            fill="none"
            stroke={tone ? STROKE[tone] : "transparent"}
            strokeWidth="8"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${value ? value.score : 0} 100`}
          />
        </svg>
        <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center gap-1 pt-2">
          <span className="font-display text-6xl font-bold tracking-tight text-white">{value ? value.score : "—"}</span>
          {value && <span className="mt-6 text-sm font-semibold text-zinc-400">/100</span>}
        </span>
      </div>
      {value ? (
        <div className="-mt-6 text-center">
          <p className="font-display text-2xl font-bold text-white">{ratingVerdict(value.score)}</p>
          <p className="mt-1 text-sm text-zinc-400">{`${formatCount(value.count)} ${value.count === 1 ? unit[0] : unit[1]}`}</p>
        </div>
      ) : (
        <p className="-mt-6 text-zinc-400">Ainda sem nota</p>
      )}
    </div>
  );
}
