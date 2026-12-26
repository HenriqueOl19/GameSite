import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/lib/catalog/types";
import { learn, nextCard, playerProfile, RESULT_AT } from "../motor";

const g = (slug: string, genres: string[], rating = 85): GameSummary => ({ id: slug.length, slug, name: slug.toUpperCase(), coverUrl: null, year: 2020, rating, genres, platformFamilies: [] });
const DECK = [g("rpg1", ["RPG"]), g("tiro1", ["Tiro"]), g("rpg2", ["RPG", "Aventura"]), g("plat1", ["Plataforma"])];
const noExplore = () => 0.99;

describe("aprender o gosto", () => {
  it("quero e zerei somam nos gêneros; pular tira", () => {
    let w = learn({}, g("a", ["RPG", "Aventura"]), "quero");
    w = learn(w, g("b", ["RPG"]), "zerei");
    w = learn(w, g("c", ["Tiro"]), "pular");
    expect(w).toEqual({ RPG: 4, Aventura: 2, Tiro: -1 });
  });
});

describe("próxima carta", () => {
  it("prefere os gêneros que a pessoa curtiu e não repete os já vistos", () => {
    expect(nextCard(DECK, new Set(["rpg1"]), { RPG: 4 }, noExplore)?.slug).toBe("rpg2");
  });

  it("sem gosto ainda, vai pela nota", () => {
    const deck = [g("ok", ["Tiro"], 76), g("top", ["Tiro"], 95)];
    expect(nextCard(deck, new Set(), {}, noExplore)?.slug).toBe("top");
  });

  it("de vez em quando explora outro gênero", () => {
    const rolls = [0.1, 0.5];
    const rand = () => rolls.shift() ?? 0;
    const pick = nextCard(DECK, new Set(), { RPG: 10 }, rand);
    expect(pick).not.toBeNull();
    expect(["rpg1", "rpg2"]).not.toContain(pick!.slug);
  });

  it("baralho acabou: null", () => {
    expect(nextCard(DECK, new Set(DECK.map((d) => d.slug)), {}, noExplore)).toBeNull();
  });
});

describe("perfil de jogador", () => {
  it("arquétipo pelo gênero mais curtido e os 3 gêneros com porcentagem", () => {
    const liked = [g("a", ["RPG"]), g("b", ["RPG", "Aventura"]), g("c", ["RPG"]), g("d", ["Plataforma"])];
    const p = playerProfile(liked);
    expect(p.archetype.name).toBe("Herói de RPG");
    expect(p.top).toEqual([
      { genre: "RPG", percent: 60 },
      { genre: "Aventura", percent: 20 },
      { genre: "Plataforma", percent: 20 },
    ]);
  });

  it("gostos bem espalhados: eclético", () => {
    const liked = ["RPG", "Tiro", "Corrida", "Luta", "Simulador"].map((x, i) => g(`j${i}`, [x]));
    expect(playerProfile(liked).archetype.name).toBe("Jogador eclético");
  });

  it("gêneros parecidos contam juntos para o arquétipo", () => {
    const liked = [g("a", ["Estratégia por turnos"]), g("b", ["Tático"]), g("c", ["RPG"])];
    expect(playerProfile(liked).archetype.name).toBe("Estrategista");
  });

  it("o resultado aparece depois de algumas cartas", () => {
    expect(RESULT_AT).toBe(15);
  });
});
