import { isEndless } from "@/lib/catalog/ficha";
import { isUnreleased } from "@/lib/catalog/lancamento";
import { backlogOrder, type ListItem } from "./lista";

export type TimeChoice = "hoje" | "fim-de-semana" | "sem-pressa";
export type Mood = "qualquer" | "relaxar" | "acao" | "historia" | "pensar";
export type Suggestion = { item: ListItem; reasons: string[] };

export const TIME_LABEL: Record<TimeChoice, string> = { hoje: "Só hoje", "fim-de-semana": "Um fim de semana", "sem-pressa": "Sem pressa" };
export const MOOD_LABEL: Record<Mood, string> = { qualquer: "Qualquer coisa", relaxar: "Relaxar", acao: "Ação", historia: "Uma boa história", pensar: "Pensar" };

/** Até quantas horas de história principal cabe em cada escolha (null = sem limite). */
const MAX_HOURS: Record<TimeChoice, number | null> = { hoje: 4, "fim-de-semana": 12, "sem-pressa": null };
const MOOD_GENRES: Record<Exclude<Mood, "qualquer">, string[]> = {
  relaxar: ["Quebra-cabeça", "Simulador", "Plataforma", "Point-and-click", "Visual novel", "Cartas e tabuleiro", "Música"],
  acao: ["Tiro", "Luta", "Hack and slash / Beat 'em up", "Corrida", "Arcade", "Esporte"],
  historia: ["RPG", "Aventura", "Point-and-click", "Visual novel"],
  pensar: ["Estratégia", "Estratégia por turnos", "Estratégia em tempo real", "Tático", "Quebra-cabeça", "Cartas e tabuleiro"],
};
const DAY = 86_400_000;

function age(ms: number): string | null {
  const months = Math.floor(ms / (30 * DAY));
  if (months >= 12) return "Na sua fila há mais de 1 ano";
  if (months >= 6) return `Na sua fila há ${months} meses`;
  return null;
}

/** Sugestões da própria lista (Jogando, depois Pausados, depois a fila na ordem da pessoa), filtradas pelo tempo e pelo clima. */
export function suggestNow(items: ListItem[], times: Record<number, number>, time: TimeChoice, mood: Mood, now: number): Suggestion[] {
  const max = MAX_HOURS[time];
  const fitsMood = (i: ListItem) => mood === "qualquer" || i.genres.some((g) => MOOD_GENRES[mood].includes(g));
  const playing = items.filter((i) => i.status === "jogando");
  const paused = items.filter((i) => i.status === "pausado").sort((a, b) => b.addedAt - a.addedAt);
  const queue = backlogOrder(items.filter((i) => i.status === "quero"));
  const firstInQueue = queue[0]?.slug;
  const out: Suggestion[] = [];
  for (const i of [...playing, ...paused, ...queue]) {
    // Ainda não saiu: não dá para jogar agora.
    if (isUnreleased(i, now)) continue;
    if (!fitsMood(i)) continue;
    const secs = times[i.id];
    const known = typeof secs === "number" && secs > 0 && !isEndless(secs);
    // Jogando e pausado já estão no meio: não some por causa do tempo total.
    const started = i.status === "jogando" || i.status === "pausado";
    if (max !== null && !started && (!known || secs > max * 3600)) continue;
    const reasons: string[] = [];
    if (i.status === "jogando") reasons.push("Você já está jogando");
    if (i.status === "pausado") reasons.push("Você pausou no meio");
    if (i.slug === firstInQueue) reasons.push("Primeiro da sua fila");
    if (known) reasons.push(`~${Math.max(1, Math.round(secs / 3600))} h para zerar`);
    const old = i.status === "quero" ? age(now - i.addedAt) : null;
    if (old) reasons.push(old);
    out.push({ item: i, reasons });
  }
  return out;
}
