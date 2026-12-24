import { describe, expect, it } from "vitest";
import { listIdOf, listPath, titleSlug } from "../slug";

describe("endereço da lista", () => {
  it("vira slug sem acento e sem símbolos", () => {
    expect(titleSlug("Jogos pra jogar com a Namorada ❤️!")).toBe("jogos-pra-jogar-com-a-namorada");
    expect(titleSlug("???")).toBe("lista");
    expect(listPath(12, "Co-op no sofá")).toBe("/listas/12-co-op-no-sofa");
  });
  it("lê o id do começo do endereço", () => {
    expect(listIdOf("12-co-op-no-sofa")).toBe(12);
    expect(listIdOf("12")).toBe(12);
    expect(listIdOf("abc")).toBeNull();
    expect(listIdOf("0-x")).toBeNull();
    expect(listIdOf("12abc")).toBeNull();
  });
});
