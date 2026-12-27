import { describe, expect, it } from "vitest";
import { getStyle } from "@/lib/catalog/styles";
import {
  EMPTY_GOSTO,
  MAX_AMADOS,
  ONBOARDING_STYLES,
  SKIP_DAYS,
  isBot,
  parseGosto,
  safeReturnPath,
  serializeGosto,
  shouldOnboard,
  toggleLoved,
  toggleStyle,
} from "../gosto";

const game = (id: number) => ({ id, slug: `jogo-${id}`, name: `Jogo ${id}`, coverUrl: null });
const DAY = 86_400_000;

describe("perfil de gosto", () => {
  it("lê o formato salvo e descarta o que for inválido", () => {
    const raw = {
      v: 1,
      gosta: ["rpg", "nao-existe", "rpg", 3],
      evita: ["terror", "rpg"],
      amados: [game(1), { id: "x", slug: "a", name: "b" }, { ...game(2), slug: "Com Espaço" }],
      feitoEm: 123,
      puladoEm: "ontem",
    };
    expect(parseGosto(raw)).toEqual({ gosta: ["rpg"], evita: ["terror"], amados: [game(1)], feitoEm: 123, puladoEm: null });
    expect(parseGosto({ v: 2 })).toBeNull();
    expect(parseGosto("lixo")).toBeNull();
  });

  it("salva e relê o mesmo perfil", () => {
    const g = { ...EMPTY_GOSTO, gosta: ["rpg"], amados: [game(5)], feitoEm: 9 };
    expect(parseGosto(JSON.parse(JSON.stringify(serializeGosto(g))))).toEqual(g);
  });

  it("marcar um estilo numa lista tira da outra; marcar de novo desmarca", () => {
    let g = toggleStyle(EMPTY_GOSTO, "rpg", "gosta");
    expect(g.gosta).toEqual(["rpg"]);
    g = toggleStyle(g, "rpg", "evita");
    expect(g).toMatchObject({ gosta: [], evita: ["rpg"] });
    g = toggleStyle(g, "rpg", "evita");
    expect(g.evita).toEqual([]);
    expect(toggleStyle(EMPTY_GOSTO, "nao-existe", "gosta")).toBe(EMPTY_GOSTO);
  });

  it("jogos amados: marca, desmarca e para no limite", () => {
    let g = toggleLoved(EMPTY_GOSTO, game(1));
    expect(g.amados).toEqual([game(1)]);
    expect(toggleLoved(g, game(1)).amados).toEqual([]);
    for (let i = 2; i <= MAX_AMADOS + 3; i++) g = toggleLoved(g, game(i));
    expect(g.amados).toHaveLength(MAX_AMADOS);
  });

  it("pede a configuração até terminar; quem pulou só volta a ver depois de alguns dias", () => {
    const now = 1_000 * DAY;
    expect(shouldOnboard(EMPTY_GOSTO, now)).toBe(true);
    expect(shouldOnboard({ ...EMPTY_GOSTO, feitoEm: now - DAY }, now)).toBe(false);
    expect(shouldOnboard({ ...EMPTY_GOSTO, puladoEm: now - DAY }, now)).toBe(false);
    expect(shouldOnboard({ ...EMPTY_GOSTO, puladoEm: now - (SKIP_DAYS + 1) * DAY }, now)).toBe(true);
  });

  it("robôs de busca não são desviados", () => {
    expect(isBot("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)")).toBe(true);
    expect(isBot("Mozilla/5.0 Chrome-Lighthouse")).toBe(true);
    expect(isBot("Mozilla/5.0 (Windows NT 10.0) Chrome/130 Safari/537.36")).toBe(false);
  });

  it("só volta para endereços do próprio site", () => {
    expect(safeReturnPath("/match")).toBe("/match");
    expect(safeReturnPath("//evil.com")).toBe("/");
    expect(safeReturnPath("https://evil.com")).toBe("/");
    expect(safeReturnPath("/\\evil.com")).toBe("/");
    expect(safeReturnPath(undefined)).toBe("/");
  });

  it("os estilos sugeridos existem", () => {
    expect(ONBOARDING_STYLES.length).toBeGreaterThanOrEqual(16);
    for (const slug of ONBOARDING_STYLES) expect(getStyle(slug), slug).toBeDefined();
  });
});
