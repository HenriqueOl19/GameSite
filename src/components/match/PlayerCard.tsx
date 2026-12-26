import type { PlayerProfile } from "@/lib/match/motor";

const BAR = ["bg-violet-400", "bg-cyan-400", "bg-emerald-400"];

/** O perfil de jogador: emoji, arquétipo, descrição e os 3 gêneros mais curtidos. */
export function PlayerCard({ profile, label = "Seu perfil de jogador" }: { profile: PlayerProfile; label?: string }) {
  const { archetype, top } = profile;
  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-zinc-950 p-6 sm:p-8">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(520px_260px_at_0%_0%,rgba(139,92,246,.35),transparent),radial-gradient(420px_260px_at_100%_100%,rgba(34,211,238,.22),transparent)]"
      />
      <div className="relative flex flex-wrap items-center gap-6">
        <span aria-hidden="true" className="grid h-28 w-28 shrink-0 place-items-center rounded-full border-2 border-white/15 bg-white/5 text-6xl">
          {archetype.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-cyan-200">{label}</p>
          <h2 className="mt-1 font-display text-3xl font-bold leading-tight text-white sm:text-4xl">{archetype.name}</h2>
          <p className="mt-2 max-w-prose text-zinc-300">{archetype.description}</p>
        </div>
      </div>
      {top.length > 0 && (
        <ul aria-label="Gêneros que você mais curtiu" className="relative mt-6 space-y-3">
          {top.map((t, i) => (
            <li key={t.genre} className="grid grid-cols-[minmax(0,9rem)_1fr_3rem] items-center gap-3 text-sm">
              <span className="truncate text-zinc-200">{t.genre}</span>
              <span className="h-2.5 overflow-hidden rounded-full bg-white/10">
                <span className={`block h-full rounded-full ${BAR[i]}`} style={{ width: `${Math.max(4, t.percent)}%` }} />
              </span>
              <span className="text-right tabular-nums text-zinc-400">{t.percent}%</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
