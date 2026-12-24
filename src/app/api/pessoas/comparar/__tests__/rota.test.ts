import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ getAuth: vi.fn(), getSessionUser: vi.fn(), getComparison: vi.fn() }));
vi.mock("@/lib/conta/auth", () => ({ getAuth: () => m.getAuth(), getSessionUser: (r: Request) => m.getSessionUser(r) }));
vi.mock("@/lib/conta/db", () => ({ getPool: () => ({ query: vi.fn() }) }));
vi.mock("@/lib/pessoas/compararDados", () => ({ getComparison: (...a: unknown[]) => m.getComparison(...a) }));

import { GET } from "../route";

const req = (q: string) => new Request(`http://localhost:3000/api/pessoas/comparar${q}`);

beforeEach(() => {
  for (const f of Object.values(m)) f.mockReset();
  m.getAuth.mockReturnValue({});
  m.getSessionUser.mockResolvedValue({ id: "u1", name: "Ana", email: "a@x.com", image: null });
});

describe("/api/pessoas/comparar", () => {
  it("devolve a comparação", async () => {
    m.getComparison.mockResolvedValue({ status: "ok", person: { handle: "b-abc12345", name: "B", image: null }, result: { common: 1 } });
    const r = await GET(req("?u=b-abc12345"));
    expect(await r.json()).toEqual({ person: { handle: "b-abc12345", name: "B", image: null }, result: { common: 1 } });
    expect(m.getComparison.mock.calls[0].slice(1)).toEqual(["u1", "abc12345"]);
  });

  it("lista escondida 403; a si mesmo 400; inexistente ou inválido 404; sem sessão 401", async () => {
    m.getComparison.mockResolvedValue({ status: "hidden" });
    expect((await GET(req("?u=b-abc12345"))).status).toBe(403);
    m.getComparison.mockResolvedValue({ status: "self" });
    expect((await GET(req("?u=b-abc12345"))).status).toBe(400);
    m.getComparison.mockResolvedValue({ status: "missing" });
    expect((await GET(req("?u=b-abc12345"))).status).toBe(404);
    expect((await GET(req("?u=-"))).status).toBe(404);
    m.getSessionUser.mockResolvedValue(null);
    expect((await GET(req("?u=b-abc12345"))).status).toBe(401);
  });
});
