import { beforeEach, describe, expect, it, vi } from "vitest";

const sortearJogo = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({ sortearJogo: (...a: unknown[]) => sortearJogo(...a) }));

import { GET } from "../route";

const call = (qs: string) => GET(new Request(`http://localhost:3000/surpresa${qs}`));

beforeEach(() => {
  sortearJogo.mockReset();
});

describe("GET /surpresa", () => {
  it("redireciona para o jogo sorteado, sem cache", async () => {
    sortearJogo.mockResolvedValue("hades");
    const res = await call("?plataforma=pc&nota=80");
    expect(res.status).toBe(307);
    expect(res.headers.get("Location")).toBe("http://localhost:3000/jogo/hades");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(sortearJogo.mock.calls[0][0]).toMatchObject({ platform: "pc", minRating: 80 });
  });

  it("sem resultado volta para a busca com o aviso", async () => {
    sortearJogo.mockResolvedValue(null);
    const res = await call("?plataforma=pc");
    expect(res.headers.get("Location")).toBe("http://localhost:3000/busca?plataforma=pc&surpresa=vazio");
  });

  it("IGDB fora do ar também volta para a busca", async () => {
    sortearJogo.mockRejectedValue(new Error("fora"));
    const res = await call("");
    expect(res.status).toBe(307);
    expect(res.headers.get("Location")).toBe("http://localhost:3000/busca?surpresa=vazio");
  });
});
