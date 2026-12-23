import type { ProfileStats } from "./perfil";

export type Badge = { id: string; label: string; icon: string; earned: boolean; hint: string };

/** Selos do perfil, calculados dos números públicos. "Zerador" só entra quando a lista está à mostra (finished != null). */
export function profileBadges(stats: ProfileStats, finished: number | null): Badge[] {
  const all: Badge[] = [
    { id: "primeira-avaliacao", label: "Primeira avaliação", icon: "★", earned: stats.reviews >= 1, hint: "Avalie um jogo que você zerou" },
    { id: "critico", label: "Crítico", icon: "✎", earned: stats.reviews >= 10, hint: "Avalie 10 jogos" },
    { id: "primeiro-topico", label: "Puxou assunto", icon: "💬", earned: stats.topics >= 1, hint: "Abra um tópico no fórum" },
    { id: "conversador", label: "Boa conversa", icon: "↩", earned: stats.replies >= 10, hint: "Responda 10 tópicos" },
    { id: "prestativo", label: "Prestativo", icon: "👍", earned: stats.helpfulReceived >= 10, hint: "Receba 10 votos “Útil”" },
    { id: "solucionador", label: "Solucionador", icon: "✓", earned: stats.solutions >= 1, hint: "Tenha uma resposta marcada como solução" },
  ];
  if (finished !== null) all.push({ id: "zerador", label: "Zerador", icon: "🏁", earned: finished >= 10, hint: "Zere 10 jogos" });
  return all;
}
