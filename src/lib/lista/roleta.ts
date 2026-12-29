/** Roleta da estante: sorteia um jogo já comprado, com cartuchos passando cada vez mais devagar. */
export const SPIN_STEPS = 16;
const FIRST_DELAY = 60;
const LAST_DELAY = 360;

export type SpinPlan<T> = { winner: T; frames: T[]; delays: number[] };

/**
 * `rand` devolve números em [0, 1). `last`: slug do último sorteado, para não sair o mesmo de novo
 * (quando houver outra opção).
 */
export function spinPlan<T extends { slug: string }>(items: T[], rand: () => number = Math.random, last?: string): SpinPlan<T> {
  const options = items.length > 1 && last ? items.filter((i) => i.slug !== last) : items;
  const winner = options[Math.floor(rand() * options.length) % options.length];
  const winIndex = items.indexOf(winner);
  // Os quadros andam pela estante, um cartucho por vez, terminando no sorteado.
  const frames = Array.from({ length: SPIN_STEPS }, (_, k) => items[(winIndex - (SPIN_STEPS - 1 - k) + items.length * SPIN_STEPS) % items.length]);
  const delays = Array.from({ length: SPIN_STEPS }, (_, k) => Math.round(FIRST_DELAY + (LAST_DELAY - FIRST_DELAY) * (k / (SPIN_STEPS - 1)) ** 2));
  return { winner, frames, delays };
}
