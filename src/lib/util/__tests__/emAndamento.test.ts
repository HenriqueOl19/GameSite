import { describe, expect, it, vi } from "vitest";
import { shareInFlight } from "../emAndamento";

describe("shareInFlight", () => {
  it("pedidos iguais ao mesmo tempo dividem uma chamada; chaves diferentes não", async () => {
    const fn = vi.fn(async (x: string) => x.toUpperCase());
    const shared = shareInFlight(fn, (x) => x);
    const res = await Promise.all([shared("a"), shared("a"), shared("b")]);
    expect(res).toEqual(["A", "A", "B"]);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("depois de terminar, inclusive com erro, a chave fica livre", async () => {
    const fn = vi.fn(async () => {
      throw new Error("falhou");
    });
    const shared = shareInFlight(fn, () => "k");
    await expect(shared()).rejects.toThrow("falhou");
    await expect(shared()).rejects.toThrow("falhou");
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
