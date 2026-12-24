import type { ListStatus } from "./lista";

/** Seção sugerida na importação: jogando agora, nunca aberto (fila) ou nenhuma (a pessoa escolhe). */
export function suggestStatus(minutes: number, recent: boolean): ListStatus | null {
  if (recent) return "jogando";
  if (minutes === 0) return "quero";
  return null;
}

/** "21 h na Steam", "35 min na Steam" ou "Nunca jogado". */
export function formatSteamTime(minutes: number): string {
  if (minutes <= 0) return "Nunca jogado";
  if (minutes < 60) return `${minutes} min na Steam`;
  return `${Math.round(minutes / 60)} h na Steam`;
}
