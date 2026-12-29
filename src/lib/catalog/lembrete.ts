import type { ReleaseInfo } from "./types";

/** Dia do lançamento (no calendário UTC do IGDB). */
export type ReleaseDay = { y: number; m: number; d: number };
type Game = { slug: string; name: string };

/** Só dá para lembrar com o dia exato e se ainda falta pelo menos um dia. */
export function releaseDay(info: ReleaseInfo, now: Date): ReleaseDay | null {
  if (info.precision !== "day" || info.timestamp === null) return null;
  const date = new Date(info.timestamp * 1000);
  const day = { y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate() };
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Date.UTC(day.y, day.m - 1, day.d) > today ? day : null;
}

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = ({ y, m, d }: ReleaseDay) => `${y}${pad(m)}${pad(d)}`;
function nextDay({ y, m, d }: ReleaseDay): ReleaseDay {
  const t = new Date(Date.UTC(y, m - 1, d + 1));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}
const title = (game: Game) => `Lançamento: ${game.name}`;
const gameUrl = (game: Game, site: string) => `${site}/jogo/${game.slug}`;

/** Evento de dia inteiro no Google Agenda. */
export function googleCalendarUrl(game: Game, day: ReleaseDay, site: string): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title(game),
    dates: `${ymd(day)}/${ymd(nextDay(day))}`,
    details: `${game.name} sai hoje. Veja preços e detalhes no SavePoint: ${gameUrl(game, site)}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Texto de iCalendar: barra, ponto e vírgula, vírgula e quebras de linha escapados. */
const escape = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Dobra a linha em pedaços de até 75 bytes (a continuação começa com espaço), sem cortar um caractere ao meio. */
function fold(line: string): string {
  const enc = new TextEncoder();
  const parts: string[] = [];
  let cur = "";
  for (const ch of line) {
    const limit = parts.length === 0 ? 75 : 74;
    if (enc.encode(cur + ch).length > limit) {
      parts.push(cur);
      cur = "";
    }
    cur += ch;
  }
  parts.push(cur);
  return parts.join("\r\n ");
}

/** Arquivo .ics (calendário do celular): evento de dia inteiro com alarme às 9h do dia. */
export function icsFile(game: Game, day: ReleaseDay, site: string, now: Date): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SavePoint//Lembrete de lançamento//PT-BR",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:lancamento-${game.slug}@savepoint`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART;VALUE=DATE:${ymd(day)}`,
    `DTEND;VALUE=DATE:${ymd(nextDay(day))}`,
    `SUMMARY:${escape(title(game))}`,
    `DESCRIPTION:${escape(`${game.name} sai hoje. Veja preços e detalhes no SavePoint.`)}`,
    `URL:${gameUrl(game, site)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escape(title(game))}`,
    "TRIGGER:PT9H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `${lines.map(fold).join("\r\n")}\r\n`;
}

/** Busca da trilha sonora: links de busca, sem conta nem afiliado. */
export function soundtrackLinks(name: string): { label: string; url: string }[] {
  const q = encodeURIComponent(`${name} soundtrack`);
  return [
    { label: "YouTube", url: `https://www.youtube.com/results?search_query=${q}` },
    { label: "Spotify", url: `https://open.spotify.com/search/${q}` },
  ];
}
