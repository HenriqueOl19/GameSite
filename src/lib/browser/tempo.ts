/** "agora", "há 5 minutos", "há 2 horas", "ontem", "há 3 dias"; depois de uma semana, a data. */
export function timeAgo(ms: number, now: number = Date.now()): string {
  const s = Math.max(0, Math.floor((now - ms) / 1000));
  const plural = (n: number, one: string, many: string) => `há ${n} ${n === 1 ? one : many}`;
  if (s < 60) return "agora";
  if (s < 3600) return plural(Math.floor(s / 60), "minuto", "minutos");
  if (s < 86400) return plural(Math.floor(s / 3600), "hora", "horas");
  if (s < 2 * 86400) return "ontem";
  if (s < 7 * 86400) return plural(Math.floor(s / 86400), "dia", "dias");
  return new Date(ms).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}
