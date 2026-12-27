import { isEndless } from "@/lib/catalog/ficha";

export type VacationItem = { slug: string; name: string; coverUrl: string | null; seconds: number | null };
export type Scheduled = { item: VacationItem; startDay: number; endDay: number };
export type VacationPlan = {
  /** Horas disponíveis, em segundos. */
  budget: number;
  scheduled: Scheduled[];
  /** O primeiro jogo que não cabe inteiro: até onde dá para chegar (0 a 1). */
  partial: { item: VacationItem; startDay: number; progress: number } | null;
  /** Tempo que sobra quando tudo cabe (segundos). */
  leftover: number;
  skipped: { item: VacationItem; reason: "sem-tempo" | "sem-fim" }[];
};

/** Tempo que falta: o tempo para zerar menos o que já foi jogado na Steam, nunca abaixo de 1 hora. */
export function remainingSeconds(seconds: number | null, steamMinutes: number | undefined): number | null {
  if (seconds === null) return null;
  if (!steamMinutes) return seconds;
  return Math.max(3600, seconds - steamMinutes * 60);
}

/** Encaixa os jogos, na ordem dada, em `days` dias de `hoursPerDay` horas. Para no primeiro que não cabe. */
export function planVacation(items: VacationItem[], days: number, hoursPerDay: number): VacationPlan {
  const perDay = hoursPerDay * 3600;
  const budget = days * perDay;
  const scheduled: Scheduled[] = [];
  const skipped: VacationPlan["skipped"] = [];
  let used = 0;
  let partial: VacationPlan["partial"] = null;
  // Dia (1, 2, ...) em que cai um instante; o fim de um jogo exato no fim do dia conta naquele dia.
  const dayAt = (t: number) => Math.floor(t / perDay) + 1;
  const dayEnd = (t: number) => Math.ceil(t / perDay);
  for (const item of items) {
    if (item.seconds === null) {
      skipped.push({ item, reason: "sem-tempo" });
      continue;
    }
    if (isEndless(item.seconds)) {
      skipped.push({ item, reason: "sem-fim" });
      continue;
    }
    // Acabou o tempo: os seguintes não entram, mas os sem tempo ainda são listados.
    if (partial || used >= budget) continue;
    if (used + item.seconds <= budget) {
      scheduled.push({ item, startDay: dayAt(used), endDay: dayEnd(used + item.seconds) });
      used += item.seconds;
    } else {
      partial = { item, startDay: dayAt(used), progress: Math.round(((budget - used) / item.seconds) * 100) / 100 };
      used = budget;
    }
  }
  return { budget, scheduled, partial, leftover: budget - used, skipped };
}
