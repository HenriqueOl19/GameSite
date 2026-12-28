import { lowestPrice } from "@/lib/browser/promocoesDesejos";
import type { StorePrice } from "@/lib/precos/types";

/** Horas de jogo por dia usadas na conta "quanto tempo leva". */
const HOURS_PER_DAY = 2;

function duration(days: number): string {
  if (days <= 1) return "1 dia";
  if (days < 14) return `uns ${days} dias`;
  if (days < 60) return `umas ${Math.ceil(days / 7)} semanas`;
  if (days < 730) return `uns ${Math.round(days / 30)} meses`;
  return `uns ${Math.round(days / 365)} anos`;
}

/** Tempo total da fila (Quero jogar) a partir do tempo para zerar de cada jogo (segundos, por id). */
export function queueSummary(ids: number[], times: Record<number, number>): { hours: number; missing: number; text: string } | null {
  let seconds = 0;
  let missing = 0;
  for (const id of ids) {
    const t = times[id];
    if (t && t > 0) seconds += t;
    else missing++;
  }
  if (seconds === 0) return null;
  const hours = Math.max(1, Math.round(seconds / 3600));
  const days = Math.ceil(hours / HOURS_PER_DAY);
  const left =
    missing === 0 ? "" : missing === 1 ? " (1 jogo sem tempo informado fica de fora)" : ` (${missing} jogos sem tempo informado ficam de fora)`;
  return { hours, missing, text: `Sua fila leva cerca de ${hours} h para zerar, ${duration(days)} jogando ${HOURS_PER_DAY} h por dia${left}.` };
}

/** Quanto custa comprar hoje toda a lista de desejos, na loja mais barata de cada jogo (centavos). */
export function wishlistTotal(
  slugs: string[],
  prices: Record<string, StorePrice[] | undefined>,
): { total: number; savings: number; priced: number; missing: number } | null {
  let total = 0;
  let savings = 0;
  let priced = 0;
  for (const slug of slugs) {
    const best = lowestPrice(prices[slug] ?? []);
    if (!best) continue;
    priced++;
    if (best.free) continue;
    total += best.final;
    savings += Math.max(0, best.initial - best.final);
  }
  if (priced === 0) return null;
  return { total, savings, priced, missing: slugs.length - priced };
}
