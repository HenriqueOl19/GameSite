/** Quantos jogos entram no duelo no máximo (oitavas de final). */
export const MAX_DUEL = 16;

/** Mata-mata: `round` são os que jogam esta rodada, `next` os que já passaram. */
export type Duel = { round: string[]; next: string[]; index: number; eliminated: string[] };

/** Arruma o estado: passa quem sobrou sozinho (número ímpar) e vira a rodada quando ela acaba. */
function settle(d: Duel): Duel {
  let { round, next, index } = d;
  for (;;) {
    if (round.length <= 1 && next.length === 0) return { ...d, round, next, index: 0 };
    if (index + 1 < round.length) return { ...d, round, next, index };
    if (index < round.length) next = [...next, round[index]];
    round = next;
    next = [];
    index = 0;
  }
}

/** Embaralha (com `rand`) e começa o duelo com até MAX_DUEL jogos. */
export function startDuel(slugs: string[], rand: () => number = Math.random): Duel {
  const list = [...new Set(slugs)];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return settle({ round: list.slice(0, MAX_DUEL), next: [], index: 0, eliminated: [] });
}

/** O par em disputa agora; null quando já há campeão. */
export const currentPair = (d: Duel): [string, string] | null =>
  d.index + 1 < d.round.length ? [d.round[d.index], d.round[d.index + 1]] : null;

/** Escolhe o vencedor do par atual (outro valor é ignorado). */
export function pick(d: Duel, winner: string): Duel {
  const pair = currentPair(d);
  if (!pair || !pair.includes(winner)) return d;
  const loser = pair[0] === winner ? pair[1] : pair[0];
  return settle({ round: d.round, next: [...d.next, winner], index: d.index + 2, eliminated: [...d.eliminated, loser] });
}

export const champion = (d: Duel): string | null => (currentPair(d) === null && d.round.length === 1 ? d.round[0] : null);

/** "Final", "Semifinal", "Quartas de final" ou "Oitavas de final", pelo tamanho da rodada. */
export function roundName(d: Duel): string {
  const n = d.round.length;
  if (n <= 2) return "Final";
  if (n <= 4) return "Semifinal";
  if (n <= 8) return "Quartas de final";
  return "Oitavas de final";
}
