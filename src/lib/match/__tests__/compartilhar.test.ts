import { describe, expect, it } from "vitest";
import { ARCHETYPES } from "../motor";
import { parseShared, shareQuery } from "../compartilhar";

const PROFILE = { archetype: ARCHETYPES.rpg, top: [{ genre: "RPG", percent: 60 }, { genre: "Aventura", percent: 20 }, { genre: "Hack and slash / Beat 'em up", percent: 20 }] };

describe("link do perfil de jogador", () => {
  it("ida e volta", () => {
    const q = shareQuery(PROFILE);
    expect(q).toMatch(/^a=rpg&g=/);
    expect(parseShared(new URLSearchParams(q))).toEqual(PROFILE);
  });

  it("aceita objeto de searchParams do Next", () => {
    const q = new URLSearchParams(shareQuery(PROFILE));
    expect(parseShared({ a: q.get("a")!, g: q.get("g")! })).toEqual(PROFILE);
  });

  it("recusa arquétipo desconhecido e ignora gêneros estranhos", () => {
    expect(parseShared(new URLSearchParams("a=hacker&g=RPG:50"))).toBeNull();
    const p = parseShared(new URLSearchParams(`a=rpg&g=${encodeURIComponent(`RPG:60|${"x".repeat(80)}:20|Tiro:500|Luta:abc|A:1|B:2|C:3`)}`));
    expect(p?.top).toEqual([{ genre: "RPG", percent: 60 }, { genre: "A", percent: 1 }, { genre: "B", percent: 2 }]);
  });

  it("sem gêneros ainda vale (só o arquétipo)", () => {
    expect(parseShared({ a: "ecletico" })).toEqual({ archetype: ARCHETYPES.ecletico, top: [] });
  });
});
