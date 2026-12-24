import { describe, expect, it } from "vitest";
import { parseListInput } from "../validar";

const g = (id: number, slug: string) => ({ id, slug, name: slug, coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: ["pc"] });
const base = { title: "Metroidvanias curtos", description: "", numbered: false, isPublic: true, items: [{ game: g(1, "a"), note: "" }, { game: g(2, "b"), note: "Ótimo para começar." }] };

describe("parseListInput", () => {
  it("aceita uma lista válida e limpa os textos", () => {
    const r = parseListInput({ ...base, title: "  Metroidvanias   curtos ", description: "Para quem está começando no gênero." });
    expect(r).toMatchObject({ ok: true, value: { title: "Metroidvanias curtos", description: "Para quem está começando no gênero.", numbered: false, isPublic: true } });
    if (r.ok) expect(r.value.items.map((i) => i.game.slug)).toEqual(["a", "b"]);
  });

  it("título curto, longo ou com link é recusado com mensagem", () => {
    expect(parseListInput({ ...base, title: "Oi" })).toMatchObject({ ok: false, message: expect.stringMatching(/título/i) });
    expect(parseListInput({ ...base, title: "x".repeat(81) })).toMatchObject({ ok: false });
    expect(parseListInput({ ...base, title: "Veja em site.com agora" })).toMatchObject({ ok: false });
  });

  it("precisa de 2 a 100 jogos, sem repetir", () => {
    expect(parseListInput({ ...base, items: [base.items[0]] })).toMatchObject({ ok: false, message: expect.stringMatching(/2 jogos/) });
    const many = Array.from({ length: 101 }, (_, i) => ({ game: g(i + 1, `j${i}`), note: "" }));
    expect(parseListInput({ ...base, items: many })).toMatchObject({ ok: false, message: expect.stringMatching(/100/) });
    const r = parseListInput({ ...base, items: [...base.items, { game: g(1, "a"), note: "" }] });
    expect(r.ok && r.value.items).toHaveLength(2);
  });

  it("comentário de jogo acima de 300 caracteres é recusado", () => {
    expect(parseListInput({ ...base, items: [base.items[0], { game: g(2, "b"), note: "a ".repeat(200) }] })).toMatchObject({ ok: false, message: expect.stringMatching(/comentário/i) });
  });

  it("formato errado é recusado", () => {
    expect(parseListInput(null)).toMatchObject({ ok: false });
    expect(parseListInput({ ...base, items: "x" })).toMatchObject({ ok: false });
    expect(parseListInput({ ...base, items: [{ game: { slug: "Bad Slug" }, note: "" }, base.items[1]] })).toMatchObject({ ok: false });
  });
});
