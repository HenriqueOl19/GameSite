import { describe, it, expect } from "vitest";
import { handleCode, profileHandle } from "../handle";

describe("handle do perfil", () => {
  it("nome curto em slug + 8 primeiros caracteres do id, minúsculos", () => {
    expect(profileHandle("Ana Souza", "AbC123xyZ999")).toBe("ana-s-abc123xy");
    expect(profileHandle("José Ávila", "q1w2e3r4t5")).toBe("jose-a-q1w2e3r4");
  });

  it("sem nome vira 'jogador'", () => {
    expect(profileHandle("", "u1")).toBe("jogador-u1");
    expect(profileHandle(null, "u1")).toBe("jogador-u1");
    expect(profileHandle("🎮", "u1")).toBe("jogador-u1");
  });

  it("extrai o código do fim do handle", () => {
    expect(handleCode("ana-s-abc123xy")).toBe("abc123xy");
    expect(handleCode("abc123xy")).toBe("abc123xy");
    expect(handleCode("ana-s-ABC")).toBeNull();
    expect(handleCode("ana-s-abc123xyz")).toBeNull();
    expect(handleCode("ana-s-")).toBeNull();
    expect(handleCode("ana s %")).toBeNull();
  });
});
