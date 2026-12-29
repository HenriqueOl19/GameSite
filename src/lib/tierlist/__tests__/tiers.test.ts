import { describe, expect, it } from "vitest";
import { arrange, coverId, EMPTY_TIERS, imageQuery, parseImageQuery, parseTiers, place, TIERS } from "../tiers";

const game = (slug: string, cover: string | null = `https://images.igdb.com/igdb/image/upload/t_cover_big/${slug}x.jpg`) => ({ slug, name: slug.toUpperCase(), coverUrl: cover });

describe("tier list", () => {
  it("tem as fileiras S, A, B, C e D", () => {
    expect(TIERS).toEqual(["S", "A", "B", "C", "D"]);
  });

  it("coloca o jogo no fim da fileira e o tira de onde estava", () => {
    let t = place(EMPTY_TIERS, "hades", "S");
    t = place(t, "celeste", "S");
    t = place(t, "hades", "B");
    expect(t.S).toEqual(["celeste"]);
    expect(t.B).toEqual(["hades"]);
    expect(place(t, "hades", null).B).toEqual([]);
  });

  it("coloca o jogo antes de outro da fileira, para ordenar do melhor ao pior", () => {
    const t = { ...EMPTY_TIERS, S: ["a", "b", "c"], A: ["d"] };
    expect(place(t, "c", "S", "a").S).toEqual(["c", "a", "b"]);
    expect(place(t, "a", "S", "c").S).toEqual(["b", "a", "c"]);
    const vindo = place(t, "d", "S", "b");
    expect(vindo.S).toEqual(["a", "d", "b", "c"]);
    expect(vindo.A).toEqual([]);
  });

  it("se o jogo de referência não está na fileira (ou é ele mesmo), vai para o fim", () => {
    const t = { ...EMPTY_TIERS, S: ["a", "b"] };
    expect(place(t, "a", "S", "zzz").S).toEqual(["b", "a"]);
    expect(place(t, "a", "S", "a").S).toEqual(["b", "a"]);
    expect(place(t, "a", "S", null).S).toEqual(["b", "a"]);
  });

  it("monta as fileiras só com os zerados; o resto fica esperando nota, e os que saíram dos zerados somem", () => {
    const tiers = { ...EMPTY_TIERS, S: ["hades", "saiu"], A: ["celeste"] };
    const { rows, pool } = arrange(tiers, [game("celeste"), game("hades"), game("ori")]);
    expect(rows.S.map((g) => g.slug)).toEqual(["hades"]);
    expect(rows.A.map((g) => g.slug)).toEqual(["celeste"]);
    expect(pool.map((g) => g.slug)).toEqual(["ori"]);
  });

  it("lê o que foi guardado e ignora o que não presta", () => {
    expect(parseTiers({ v: 1, tiers: { S: ["hades", 3, "Hades!"], A: "x", Z: ["a"] } })).toEqual({ ...EMPTY_TIERS, S: ["hades"] });
    expect(parseTiers({ v: 2 })).toBeNull();
    // O mesmo jogo em duas fileiras fica só na primeira.
    expect(parseTiers({ v: 1, tiers: { S: ["hades"], B: ["hades"] } })?.B).toEqual([]);
  });

  it("tira o id da capa do IGDB; outras imagens não servem", () => {
    expect(coverId("https://images.igdb.com/igdb/image/upload/t_cover_big/co4jni.jpg")).toBe("co4jni");
    expect(coverId("https://images.igdb.com/igdb/image/upload/t_cover_big/co4jni.webp")).toBe("co4jni");
    expect(coverId("https://exemplo.com/co4jni.jpg")).toBeNull();
    expect(coverId(null)).toBeNull();
  });

  it("o link da imagem leva só ids de capa, e volta igual", () => {
    const { rows } = arrange({ ...EMPTY_TIERS, S: ["hades", "sem-capa"], C: ["celeste"] }, [game("hades"), game("sem-capa", null), game("celeste")]);
    const q = imageQuery(rows);
    expect(q).toBe("S=hadesx&C=celestex");
    expect(parseImageQuery(new URLSearchParams(q))).toEqual({ S: ["hadesx"], A: [], B: [], C: ["celestex"], D: [] });
  });

  it("o link da imagem recusa texto qualquer e limita quantas capas por fileira", () => {
    const many = Array.from({ length: 40 }, (_, i) => `co${i}`).join(".");
    const parsed = parseImageQuery(new URLSearchParams(`S=${many}&A=<script>.ok1&X=co1`));
    expect(parsed.S).toHaveLength(14);
    expect(parsed.A).toEqual(["ok1"]);
  });
});
