import { describe, expect, it } from "vitest";
import { gameFit } from "../combina";
import { EMPTY_GOSTO } from "../gosto";

const game = { slug: "hades", styleSlugs: ["rpg", "acao", "fantasia"], platformFamilies: ["pc", "nintendo"] as ("pc" | "nintendo")[], similarSlugs: ["celeste", "dead-cells"] };

describe("combina com você?", () => {
  it("estilo curtido, nos seus consoles e parecido com um jogo amado: combina", () => {
    const g = { ...EMPTY_GOSTO, gosta: ["rpg", "fantasia"], amados: [{ id: 1, slug: "celeste", name: "Celeste", coverUrl: null }] };
    expect(gameFit(game, g, ["nintendo", "playstation"])).toEqual({
      verdict: "combina",
      reasons: [
        { tone: "bom", text: "Sai no seu Nintendo" },
        { tone: "bom", text: "Estilos que você curte: RPG e Fantasia" },
        { tone: "bom", text: "Parecido com Celeste, que você amou" },
      ],
    });
  });

  it("fora dos consoles ou de estilo dispensado: pode não ser para você", () => {
    const fit = gameFit(game, { ...EMPTY_GOSTO, evita: ["acao"] }, ["playstation", "xbox"]);
    expect(fit.verdict).toBe("talvez-nao");
    expect(fit.reasons).toEqual([
      { tone: "ruim", text: "Não sai nos seus consoles" },
      { tone: "ruim", text: "Estilo que você dispensa: Ação" },
    ]);
  });

  it("só a plataforma: mostra o motivo, sem veredito; sem perfil, nada", () => {
    expect(gameFit(game, EMPTY_GOSTO, ["pc"])).toEqual({ verdict: null, reasons: [{ tone: "bom", text: "Sai no seu PC" }] });
    expect(gameFit(game, EMPTY_GOSTO, [])).toEqual({ verdict: null, reasons: [] });
  });

  it("jogo que a pessoa amou ou marcou como 'não curti'", () => {
    expect(gameFit(game, { ...EMPTY_GOSTO, amados: [{ id: 2, slug: "hades", name: "Hades", coverUrl: null }] }, []).reasons).toEqual([
      { tone: "bom", text: "Você marcou como um dos jogos que amou" },
    ]);
    expect(gameFit(game, { ...EMPTY_GOSTO, naoCurti: ["hades"] }, []).verdict).toBe("talvez-nao");
  });
});
