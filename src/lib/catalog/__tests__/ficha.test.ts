import { describe, expect, it } from "vitest";
import { isEndless, formatHours, friendsLines, mapClassInd, mapFriends, mapGameModes, mapPortuguese, mapTimeToBeat } from "../ficha";

const lang = (locale: string, type: number) => ({ language: { locale }, language_support_type: type });

describe("mapPortuguese", () => {
  it("pt-BR com interface e legendas", () => {
    expect(mapPortuguese({ language_supports: [lang("pt-BR", 3), lang("pt-BR", 2), lang("fr-FR", 1)] })).toEqual({
      kind: "pt-BR",
      interface: true,
      subtitles: true,
      audio: false,
    });
  });

  it("só português de Portugal", () => {
    expect(mapPortuguese({ language_supports: [lang("pt-PT", 1)] })).toEqual({
      kind: "pt-PT",
      interface: false,
      subtitles: false,
      audio: true,
    });
  });

  it("tem dados de idioma, mas nenhum em português", () => {
    expect(mapPortuguese({ language_supports: [lang("fr-FR", 3)] })).toEqual({ kind: "none" });
  });

  it("sem nenhum dado de idioma é 'sem informação', nunca 'sem português'", () => {
    expect(mapPortuguese({})).toEqual({ kind: "unknown" });
    expect(mapPortuguese({ language_supports: [] })).toEqual({ kind: "unknown" });
  });
});

describe("mapClassInd", () => {
  it("pega a classificação da ClassInd entre as de vários países", () => {
    expect(
      mapClassInd({
        age_ratings: [
          { organization: 1, rating_category: { rating: "M" } },
          { organization: 6, rating_category: { rating: "16" } },
        ],
      }),
    ).toBe("16");
  });

  it("sem ClassInd, ou com valor desconhecido, devolve null", () => {
    expect(mapClassInd({ age_ratings: [{ organization: 2, rating_category: { rating: "16" } }] })).toBeNull();
    expect(mapClassInd({ age_ratings: [{ organization: 6, rating_category: { rating: "AL" } }] })).toBeNull();
    expect(mapClassInd({ age_ratings: [{ organization: 6, rating_category: { rating: "X" } }] })).toBeNull();
    expect(mapClassInd({})).toBeNull();
  });
});

describe("mapGameModes", () => {
  it("mantém só os modos conhecidos, aceitando ids ou objetos", () => {
    expect(mapGameModes({ game_modes: [1, 3, 99] })).toEqual([1, 3]);
    expect(mapGameModes({ game_modes: [{ id: 1 }] })).toEqual([1]);
    expect(mapGameModes({})).toEqual([]);
  });
});

describe("mapTimeToBeat", () => {
  it("mantém os tempos e a quantidade de jogadores", () => {
    expect(mapTimeToBeat({ hastily: 156960, normally: 414000, completely: 623880, count: 29 })).toEqual({
      hastily: 156960,
      normally: 414000,
      completely: 623880,
      count: 29,
    });
  });

  it("zero vira null, e sem nenhum tempo devolve null", () => {
    expect(mapTimeToBeat({ hastily: 0, normally: 3600, completely: null })).toEqual({
      hastily: null,
      normally: 3600,
      completely: null,
      count: null,
    });
    expect(mapTimeToBeat({ hastily: 0, normally: null })).toBeNull();
    expect(mapTimeToBeat(undefined)).toBeNull();
  });

  it("os tempos ficam em ordem: principal ≤ extras ≤ 100%", () => {
    const H = 3600;
    // Ruído pequeno (até 1,5×): o maior desce para o da categoria de cima.
    expect(mapTimeToBeat({ hastily: 13 * H, normally: 12 * H, completely: 25 * H, count: 25 })).toMatchObject({ hastily: 12 * H, normally: 12 * H, completely: 25 * H });
    // Diferença grande: o número errado some (GTA VI: 837 h / 3678 h / 180 h).
    expect(mapTimeToBeat({ hastily: 837 * H, normally: 3678 * H, completely: 180 * H, count: 12 })).toMatchObject({ hastily: null, normally: null, completely: 180 * H });
    // Só a principal fora: extras e 100% ficam.
    expect(mapTimeToBeat({ hastily: 455 * H, normally: 124 * H, completely: 161 * H })).toMatchObject({ hastily: null, normally: 124 * H, completely: 161 * H });
    // Extras acima do 100%, principal certa.
    expect(mapTimeToBeat({ hastily: 3 * H, normally: 182 * H, completely: 65 * H })).toMatchObject({ hastily: 3 * H, normally: null, completely: 65 * H });
    // Sem 100%: compara principal com extras.
    expect(mapTimeToBeat({ hastily: 21 * H, normally: 3 * H, completely: null })).toMatchObject({ hastily: null, normally: 3 * H });
  });
});

describe("formatHours", () => {
  it("arredonda para a hora mais próxima", () => {
    expect(formatHours(156960)).toBe("44 h");
    expect(formatHours(414000)).toBe("115 h");
    expect(formatHours(5400)).toBe("2 h");
  });

  it("400 horas ou mais vira infinito (jogos sem fim)", () => {
    expect(formatHours(399 * 3600)).toBe("399 h");
    expect(formatHours(400 * 3600)).toBe("∞");
    expect(formatHours(34005 * 3600)).toBe("∞");
    expect(isEndless(400 * 3600)).toBe(true);
    expect(isEndless(399 * 3600)).toBe(false);
  });

  it("abaixo de 1 hora", () => {
    expect(formatHours(1800)).toBe("menos de 1 h");
  });
});

describe("jogar com amigos", () => {
  it("junta os modos de todas as plataformas (o maior número de jogadores)", () => {
    const stardew = {
      multiplayer_modes: [
        { onlinecoop: true, onlinecoopmax: 4, lancoop: true, offlinecoop: false, splitscreen: false },
        { onlinecoop: true, onlinecoopmax: 2, offlinecoop: false, splitscreen: false },
      ],
    };
    expect(friendsLines(mapFriends(stardew)!)).toEqual(["Cooperativo online até 4 jogadores"]);
  });

  it("sofá, tela dividida, campanha e entrar a qualquer hora", () => {
    const ittt = { multiplayer_modes: [{ campaigncoop: true, dropin: true, offlinecoop: true, offlinecoopmax: 2, onlinecoop: true, onlinecoopmax: 2, splitscreen: true }] };
    expect(friendsLines(mapFriends(ittt)!)).toEqual([
      "Cooperativo online até 2 jogadores",
      "No mesmo sofá (tela dividida) até 2 jogadores",
      "Campanha em cooperativo",
      "Dá para entrar e sair a qualquer hora",
    ]);
  });

  it("só competitivo online", () => {
    expect(friendsLines(mapFriends({ multiplayer_modes: [{ onlinemax: 64 }] })!)).toEqual(["Multijogador online até 64 jogadores"]);
  });

  it("sem nada para jogar junto, null", () => {
    expect(mapFriends({})).toBeNull();
    expect(mapFriends({ multiplayer_modes: [{ onlinecoop: false, offlinecoopmax: 1, onlinemax: 1 }] })).toBeNull();
    expect(mapFriends({ multiplayer_modes: "x" })).toBeNull();
  });
});
