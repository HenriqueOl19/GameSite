import { describe, expect, it } from "vitest";
import { shortName } from "../nome";

describe("shortName", () => {
  it("primeiro nome e inicial do último", () => {
    expect(shortName("Ana Souza Lima")).toBe("Ana L.");
    expect(shortName("  ana   souza ")).toBe("ana S.");
    expect(shortName("Ana")).toBe("Ana");
    expect(shortName("")).toBe("Jogador");
    expect(shortName("   ")).toBe("Jogador");
  });
});
