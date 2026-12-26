import { beforeEach, describe, expect, it, vi } from "vitest";

const getEmAlta = vi.hoisted(() => vi.fn());
vi.mock("@/lib/catalog/catalog", () => ({ getEmAlta: (...a: unknown[]) => getEmAlta(...a) }));

import { GET } from "../route";

beforeEach(() => {
  getEmAlta.mockReset();
  getEmAlta.mockResolvedValue([]);
});

describe("/api/em-alta", () => {
  it("em alta numa plataforma, com cache", async () => {
    getEmAlta.mockResolvedValue([{ slug: "a" }]);
    const r = await GET(new Request("http://x/api/em-alta?plataforma=playstation"));
    expect(await r.json()).toEqual({ games: [{ slug: "a" }] });
    expect(getEmAlta).toHaveBeenCalledWith(20, undefined, "playstation");
    expect(r.headers.get("Cache-Control")).toContain("s-maxage");
  });

  it("plataforma desconhecida: 400", async () => {
    expect((await GET(new Request("http://x/api/em-alta?plataforma=atari"))).status).toBe(400);
    expect(getEmAlta).not.toHaveBeenCalled();
  });

  it("IGDB fora: 503 sem cache", async () => {
    getEmAlta.mockImplementation(async () => {
      throw new Error("igdb");
    });
    const r = await GET(new Request("http://x/api/em-alta?plataforma=pc"));
    expect(r.status).toBe(503);
    expect(r.headers.get("Cache-Control")).toBe("no-store");
  });
});
