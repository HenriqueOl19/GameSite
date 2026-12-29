import { describe, expect, it } from "vitest";
import { googleCalendarUrl, icsFile, releaseDay, soundtrackLinks } from "../lembrete";
import type { ReleaseInfo } from "../types";

const day = (iso: string): ReleaseInfo => ({ timestamp: Date.parse(iso) / 1000, year: 2027, month: 3, quarter: 1, precision: "day" });
const now = new Date("2026-12-29T15:00:00Z");
const game = { slug: "hades-ii", name: "Hades II" };

describe("lembrete de lançamento", () => {
  it("só existe com o dia exato e ainda no futuro", () => {
    expect(releaseDay(day("2027-03-10T00:00:00Z"), now)).toEqual({ y: 2027, m: 3, d: 10 });
    expect(releaseDay(day("2026-12-29T00:00:00Z"), now)).toBeNull(); // sai hoje: não precisa lembrar
    expect(releaseDay(day("2026-01-01T00:00:00Z"), now)).toBeNull();
    expect(releaseDay({ timestamp: null, year: 2027, month: 3, quarter: null, precision: "month" }, now)).toBeNull();
  });

  it("monta o evento de dia inteiro no Google Agenda, com o link do jogo", () => {
    const url = new URL(googleCalendarUrl(game, { y: 2027, m: 3, d: 10 }, "https://site.test"));
    expect(url.origin + url.pathname).toBe("https://calendar.google.com/calendar/render");
    expect(url.searchParams.get("action")).toBe("TEMPLATE");
    expect(url.searchParams.get("text")).toBe("Lançamento: Hades II");
    expect(url.searchParams.get("dates")).toBe("20270310/20270311");
    expect(url.searchParams.get("details")).toContain("https://site.test/jogo/hades-ii");
  });

  it("o dia seguinte vira o mês e o ano direito", () => {
    expect(new URL(googleCalendarUrl(game, { y: 2027, m: 12, d: 31 }, "https://s")).searchParams.get("dates")).toBe("20271231/20280101");
  });

  it("gera o arquivo de calendário com alarme às 9h do dia, em linhas CRLF", () => {
    const ics = icsFile({ slug: "a", name: "Jogo; com, vírgula" }, { y: 2027, m: 3, d: 10 }, "https://site.test", new Date("2026-12-29T15:00:00Z"));
    expect(ics.split("\r\n")).toEqual(
      expect.arrayContaining([
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "BEGIN:VEVENT",
        "UID:lancamento-a@savepoint",
        "DTSTAMP:20261229T150000Z",
        "DTSTART;VALUE=DATE:20270310",
        "DTEND;VALUE=DATE:20270311",
        "SUMMARY:Lançamento: Jogo\\; com\\, vírgula",
        "URL:https://site.test/jogo/a",
        "TRIGGER:PT9H",
        "END:VCALENDAR",
      ]),
    );
    expect(ics.endsWith("\r\n")).toBe(true);
  });
  it("quebra linhas longas em até 75 bytes, como o padrão de calendário pede, sem perder texto", () => {
    const name = "Ação Épica com um Nome Bem Comprido Demais Para Caber Numa Linha Só";
    const ics = icsFile({ slug: "b", name }, { y: 2027, m: 3, d: 10 }, "https://site.test", now);
    const lines = ics.split("\r\n");
    for (const line of lines) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(ics.replace(/\r\n /g, "")).toContain(`SUMMARY:Lançamento: ${name}`);
  });
});

describe("trilha sonora", () => {
  it("busca a trilha do jogo no YouTube e no Spotify", () => {
    const [yt, sp] = soundtrackLinks("Hollow Knight");
    expect(yt).toEqual({ label: "YouTube", url: "https://www.youtube.com/results?search_query=Hollow%20Knight%20soundtrack" });
    expect(sp).toEqual({ label: "Spotify", url: "https://open.spotify.com/search/Hollow%20Knight%20soundtrack" });
  });
});
