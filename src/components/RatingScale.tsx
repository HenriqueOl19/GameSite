const BANDS = [
  { from: 0, to: 49, label: "Mal avaliado", color: "bg-rose-500/70" },
  { from: 50, to: 74, label: "Misto", color: "bg-amber-500/70" },
  { from: 75, to: 89, label: "Bem avaliado", color: "bg-emerald-600/70" },
  { from: 90, to: 100, label: "Aclamado", color: "bg-emerald-400" },
];

/** Régua 0–100 com as faixas de veredito e um marcador na nota. */
export function RatingScale({ score }: { score: number }) {
  const band = BANDS.find((b) => score >= b.from && score <= b.to) ?? BANDS[0];
  return (
    <div role="img" aria-label={`Faixa: ${band.label} (${band.from} a ${band.to})`} className="w-full">
      <div className="relative flex h-2.5 gap-0.5">
        {BANDS.map((b) => (
          <span
            key={b.label}
            className={`h-full first:rounded-l-full last:rounded-r-full ${b.color} ${b === band ? "" : "opacity-35"}`}
            style={{ width: `${b.to - b.from + 1}%` }}
          />
        ))}
        <span
          className="absolute -top-1.5 h-5 w-1.5 -translate-x-1/2 rounded-full bg-white shadow-[0_0_0_3px_rgb(9_9_11)]"
          style={{ left: `${score}%` }}
        />
      </div>
      <div aria-hidden="true" className="mt-2 flex text-[11px] text-zinc-500">
        {BANDS.map((b) => (
          <span key={b.label} className={`truncate ${b === band ? "font-semibold text-zinc-200" : ""}`} style={{ width: `${b.to - b.from + 1}%` }}>
            {b.label}
          </span>
        ))}
      </div>
    </div>
  );
}
