import { beforeEach, describe, expect, it, vi } from "vitest";

const sortearJogo = vi.fn();
const gostoDosJogos = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({
  sortearJogo: (...a: unknown[]) => sortearJogo(...a),
  gostoDosJogos: (...a: unknown[]) => gostoDosJogos(...a),
}));

import { GET } from "../route";

const call = (qs: string) => GET(new Request(`http://localhost:3000/surpresa${qs}`));

beforeEach(() => {
  sortearJogo.mockReset();
  gostoDosJogos.mockReset();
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

  it("com gosto, lê os estilos dos jogos válidos e sorteia por eles", async () => {
    gostoDosJogos.mockResolvedValue({ genreIds: [31], exclude: ["hades", "celeste"] });
    sortearJogo.mockResolvedValue("dead-cells");
    const res = await call("?plataforma=pc&gosto=hades,celeste,MAU!,hades");
    expect(gostoDosJogos).toHaveBeenCalledWith(["hades", "celeste"]);
    expect(sortearJogo.mock.calls[0][3]).toEqual({ genreIds: [31], exclude: ["hades", "celeste"] });
    expect(res.headers.get("Location")).toBe("http://localhost:3000/jogo/dead-cells");
  });

  it("gosto sem estilos sorteia sem ele", async () => {
    gostoDosJogos.mockResolvedValue({ genreIds: [], exclude: ["x"] });
    sortearJogo.mockResolvedValue("hades");
    await call("?gosto=x");
    expect(sortearJogo.mock.calls[0][3]).toBeUndefined();
  });

  it("sorteia só nos consoles do cookie, a não ser que peça todas", async () => {
    sortearJogo.mockResolvedValue("mario");
    const withCookie = (qs: string) => GET(new Request(`http://localhost:3000/surpresa${qs}`, { headers: { cookie: "x=1; gamesite-consoles=nintendo" } }));
    await withCookie("");
    expect(sortearJogo.mock.calls[0][0]).toMatchObject({ mine: ["nintendo"], allPlatforms: false });
    await withCookie("?plataforma=todas");
    expect(sortearJogo.mock.calls[1][0]).toMatchObject({ mine: ["nintendo"], allPlatforms: true });
  });
});
