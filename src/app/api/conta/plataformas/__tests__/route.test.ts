import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ getAuth: vi.fn(), getSessionUser: vi.fn(), getPlatforms: vi.fn(), setPlatforms: vi.fn() }));
vi.mock("@/lib/conta/auth", () => ({ getAuth: () => m.getAuth(), getSessionUser: (r: Request) => m.getSessionUser(r) }));
vi.mock("@/lib/conta/db", () => ({ getPool: () => ({ query: vi.fn() }) }));
vi.mock("@/lib/plataformas/dados", () => ({ getPlatforms: (...a: unknown[]) => m.getPlatforms(...a), setPlatforms: (...a: unknown[]) => m.setPlatforms(...a) }));

import { GET, PUT } from "../route";

const ORIGIN = "http://localhost:3000";
const req = (method: string, body?: unknown) =>
  new Request(`${ORIGIN}/api/conta/plataformas`, { method, headers: { "content-type": "application/json", origin: ORIGIN }, body: body === undefined ? undefined : JSON.stringify(body) });

beforeEach(() => {
  for (const f of Object.values(m)) f.mockReset();
  m.getAuth.mockReturnValue({});
  m.getSessionUser.mockResolvedValue({ id: "u1", name: "Ana", email: "a@x.com", image: null });
});

describe("/api/conta/plataformas", () => {
  it("GET devolve os consoles da conta", async () => {
    m.getPlatforms.mockResolvedValue(["playstation"]);
    expect(await (await GET(req("GET"))).json()).toEqual({ platforms: ["playstation"] });
  });

  it("PUT guarda só as conhecidas; formato errado 400; sem sessão 401", async () => {
    expect(await (await PUT(req("PUT", { platforms: ["xbox", "atari", "playstation"] }))).json()).toEqual({ platforms: ["playstation", "xbox"] });
    expect(m.setPlatforms.mock.calls[0].slice(1)).toEqual(["u1", ["playstation", "xbox"]]);
    expect((await PUT(req("PUT", { platforms: "pc" }))).status).toBe(400);
    m.getSessionUser.mockResolvedValue(null);
    expect((await PUT(req("PUT", { platforms: [] }))).status).toBe(401);
  });
});
