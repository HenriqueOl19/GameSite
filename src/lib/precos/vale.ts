import { summarize, type HistoryPoint } from "./historico";
import type { PriceStore } from "./types";

/**
 * bom: no menor preço do período (ou até 5% acima) e abaixo do normal.
 * promocao: abaixo do normal, mas já esteve mais barato.
 * esperar: no preço normal, mas teve promoção no período.
 * estavel: não teve promoção no período.
 */
export type BuyAdviceKind = "bom" | "promocao" | "esperar" | "estavel";

export type BuyAdvice = {
  kind: BuyAdviceKind;
  now: { final: number; store: PriceStore };
  lowest: { final: number; store: PriceStore; day: string };
  usual: number;
  /** Quantas promoções separadas houve (dias seguidos em promoção contam como uma). */
  sales: number;
};

/** Veredito "vale a pena comprar agora?" a partir do histórico (em centavos). */
export function buyAdvice(points: HistoryPoint[], today: string): BuyAdvice | null {
  const usable = points.filter((p) => p.day <= today);
  const summary = summarize(usable, today);
  if (!summary) return null;

  const lastDay = usable.reduce((d, p) => (p.day > d ? p.day : d), usable[0].day);
  const now = usable.filter((p) => p.day === lastDay).reduce((a, b) => (b.final < a.final ? b : a));

  const days = [...new Set(usable.map((p) => p.day))].sort();
  let sales = 0;
  let inSale = false;
  for (const d of days) {
    const sale = usable.some((p) => p.day === d && p.final < p.initial);
    if (sale && !inSale) sales++;
    inSale = sale;
  }

  const { lowest, usual } = summary;
  // Conta em inteiros: até 5% acima do menor preço.
  const nearLowest = now.final * 100 <= lowest.final * 105;
  const kind: BuyAdviceKind =
    now.final < usual ? (nearLowest ? "bom" : "promocao") : sales > 0 ? "esperar" : "estavel";

  return { kind, now: { final: now.final, store: now.store }, lowest, usual, sales };
}
