import { describe, expect, it } from "vitest";
import { decodeListLink, encodeListLink, MAX_SHARED } from "../listaLink";

describe("link da lista", () => {
  it("ida e volta", () => {
    const items = [{ slug: "elden-ring", status: "quero" as const }, { slug: "hades", status: "zerei" as const }, { slug: "celeste", status: "jogando" as const }];
    const l = encodeListLink(items);
    expect(l).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeListLink(l)).toEqual(items);
  });

  it("pausado vai como 'p'", () => {
    const l = encodeListLink([{ slug: "hades", status: "pausado" }]);
    expect(Buffer.from(l, "base64url").toString()).toBe("hades:p");
    expect(decodeListLink(l)).toEqual([{ slug: "hades", status: "pausado" }]);
  });

  it("lista de desejos vai como 'd'", () => {
    const l = encodeListLink([{ slug: "hades", status: "desejo" }]);
    expect(Buffer.from(l, "base64url").toString()).toBe("hades:d");
    expect(decodeListLink(l)).toEqual([{ slug: "hades", status: "desejo" }]);
  });

  it("base64 inválido ou vazio dá null", () => {
    expect(decodeListLink("%%%")).toBeNull();
    expect(decodeListLink("")).toBeNull();
    expect(decodeListLink(encodeListLink([]))).toBeNull();
  });

  it("descarta situação desconhecida, slug estranho e repetidos", () => {
    const raw = Buffer.from("a:q,b:x,../c:z,a:z,d-1:j").toString("base64url");
    expect(decodeListLink(raw)).toEqual([{ slug: "a", status: "quero" }, { slug: "d-1", status: "jogando" }]);
  });

  it("corta em 100", () => {
    const items = Array.from({ length: 150 }, (_, i) => ({ slug: `j${i}`, status: "quero" as const }));
    expect(decodeListLink(encodeListLink(items))).toHaveLength(MAX_SHARED);
    expect(MAX_SHARED).toBe(100);
  });

  it("códigos que são nomes de propriedades do objeto não passam", () => {
    for (const code of ["constructor", "toString", "valueOf", "__proto__"]) {
      expect(decodeListLink(Buffer.from(`minecraft:${code}`).toString("base64url"))).toBeNull();
    }
  });
});
