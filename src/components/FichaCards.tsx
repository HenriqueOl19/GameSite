import type { ReactNode } from "react";
import { ENDLESS_HOURS, formatHours, GAME_MODE_LABEL, isEndless, friendsLines, type FriendsPlay } from "@/lib/catalog/ficha";
import type { ClassInd, PortugueseSupport, TimeToBeat } from "@/lib/catalog/types";

type Props = {
  portuguese: PortugueseSupport;
  classInd: ClassInd | null;
  timeToBeat: TimeToBeat | null;
  gameModes: number[];
  friends?: FriendsPlay | null;
};

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="glass rounded-2xl p-5">
      <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-zinc-300">{title}</h2>
      {children}
    </section>
  );
}

function Icon({ d, className = "h-4 w-4" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

const CHECK = "M5 12.5l4.5 4.5L19 7.5";
const CROSS = "M7 7l10 10M17 7L7 17";

function PortugueseCard({ portuguese }: { portuguese: PortugueseSupport }) {
  if (portuguese.kind === "unknown") {
    return (
      <Card title="Em português">
        <p className="text-sm text-zinc-500">Sem informação de idiomas</p>
      </Card>
    );
  }
  if (portuguese.kind === "none") {
    return (
      <Card title="Em português">
        <p className="flex items-center gap-2 text-sm text-zinc-300">
          <Icon d={CROSS} className="h-4 w-4 text-rose-400" />
          Sem português
        </p>
      </Card>
    );
  }
  const items = [
    { label: "Interface", on: portuguese.interface },
    { label: "Legendas", on: portuguese.subtitles },
    { label: "Áudio", on: portuguese.audio },
  ];
  return (
    <Card title="Em português">
      {portuguese.kind === "pt-PT" && <p className="mb-2 text-xs text-amber-300">Só em português de Portugal</p>}
      <ul className="flex flex-wrap gap-2">
        {items.map(({ label, on }) => (
          <li
            key={label}
            data-on={on ? "true" : "false"}
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
              on ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300" : "border-white/10 text-zinc-500"
            }`}
          >
            <Icon d={on ? CHECK : CROSS} className="h-3.5 w-3.5" />
            <span>{label}</span>
            <span className="sr-only">{on ? ": sim" : ": não"}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

const CLASS_IND_STYLE: Record<ClassInd, { bg: string; text: string; border?: string }> = {
  L: { bg: "#0c9447", text: "#ffffff" },
  "10": { bg: "#0f7dc2", text: "#ffffff" },
  "12": { bg: "#f8c411", text: "#18181b" },
  "14": { bg: "#e67824", text: "#ffffff" },
  "16": { bg: "#db2827", text: "#ffffff" },
  "18": { bg: "#1d1815", text: "#ffffff", border: "rgb(255 255 255 / 0.4)" },
};

/** Selo colorido do ClassInd. */
export function ClassIndBadge({ rating, size = "md" }: { rating: ClassInd; size?: "sm" | "md" }) {
  const style = CLASS_IND_STYLE[rating];
  return (
    <span
      data-rating={rating}
      style={{ backgroundColor: style.bg, color: style.text, borderColor: style.border ?? style.bg }}
      className={`flex shrink-0 items-center justify-center rounded-md border-2 font-display font-bold ${size === "sm" ? "h-8 w-8 text-sm" : "h-10 w-10 text-lg"}`}
    >
      {rating}
    </span>
  );
}

function ClassIndCard({ rating }: { rating: ClassInd }) {
  const description = rating === "L" ? "Livre para todos os públicos" : `Não recomendado para menores de ${rating} anos`;
  return (
    <Card title="Classificação indicativa">
      <div className="flex items-center gap-3">
        <ClassIndBadge rating={rating} />
        <p className="text-sm text-zinc-300">{description}</p>
      </div>
    </Card>
  );
}

function TimeToBeatCard({ time }: { time: TimeToBeat }) {
  const columns = [
    { label: "História principal", value: time.hastily },
    { label: "História + extras", value: time.normally },
    { label: "100%", value: time.completely },
  ].filter((c): c is { label: string; value: number } => c.value !== null);
  return (
    <Card title="Tempo para zerar">
      <dl className="grid grid-cols-3 gap-2 text-center">
        {columns.map(({ label, value }) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-[11px] leading-tight text-zinc-400">{label}</dt>
            {isEndless(value) ? (
              <dd aria-label={`Mais de ${ENDLESS_HOURS} horas`} title={`Mais de ${ENDLESS_HOURS} horas`} className="font-display text-2xl font-bold leading-7 text-white">
                ∞
              </dd>
            ) : (
              <dd className="font-display text-xl font-bold text-white">{formatHours(value)}</dd>
            )}
          </div>
        ))}
      </dl>
      {columns.some((c) => isEndless(c.value)) && (
        <p className="mt-3 text-xs text-zinc-400">∞ = mais de {ENDLESS_HOURS} horas: jogo sem fim definido.</p>
      )}
      {time.count !== null && <p className="mt-3 text-xs text-zinc-500">Com base em {time.count} {time.count === 1 ? "jogador" : "jogadores"}</p>}
    </Card>
  );
}

const MODE_ICON: Record<number, string> = {
  1: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 21a7 7 0 0 1 14 0",
  2: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a6.5 6.5 0 0 1 3.5 6",
  3: "M7 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20a5 5 0 0 1 10 0M12 20a5 5 0 0 1 10 0",
  4: "M3 5h18v14H3zM12 5v14",
  5: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",
  6: "M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z",
};

function GameModesCard({ modes }: { modes: number[] }) {
  return (
    <Card title="Modos de jogo">
      <ul className="flex flex-wrap gap-2">
        {modes.map((id) => (
          <li key={id} className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-zinc-200">
            <Icon d={MODE_ICON[id]} className="h-3.5 w-3.5 text-cyan-300" />
            {GAME_MODE_LABEL[id]}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function FriendsCard({ friends }: { friends: FriendsPlay }) {
  return (
    <Card title="Jogar com amigos">
      <ul className="space-y-1.5 text-sm text-zinc-200">
        {friendsLines(friends).map((line) => (
          <li key={line} className="flex items-start gap-2">
            <Icon d={MODE_ICON[3]} className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
            {line}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function FichaCards({ portuguese, classInd, timeToBeat, gameModes, friends = null }: Props) {
  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <PortugueseCard portuguese={portuguese} />
      {classInd && <ClassIndCard rating={classInd} />}
      {timeToBeat && <TimeToBeatCard time={timeToBeat} />}
      {gameModes.length > 0 && <GameModesCard modes={gameModes} />}
      {friends && <FriendsCard friends={friends} />}
    </div>
  );
}
