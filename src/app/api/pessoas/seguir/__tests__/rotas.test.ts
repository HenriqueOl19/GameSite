import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  getAuth: vi.fn(), getSessionUser: vi.fn(),
  follow: vi.fn(), unfollow: vi.fn(), followState: vi.fn(), getFollowing: vi.fn(), getFeed: vi.fn(),
}));
vi.mock("@/lib/conta/auth", () => ({ getAuth: () => m.getAuth(), getSessionUser: (r: Request) => m.getSessionUser(r) }));
vi.mock("@/lib/conta/db", () => ({ getPool: () => ({ query: vi.fn() }) }));
vi.mock("@/lib/pessoas/dados", () => ({
  follow: (...a: unknown[]) => m.follow(...a),
  unfollow: (...a: unknown[]) => m.unfollow(...a),
  followState: (...a: unknown[]) => m.followState(...a),
  getFollowing: (...a: unknown[]) => m.getFollowing(...a),
  getFeed: (...a: unknown[]) => m.getFeed(...a),
}));

import { DELETE as deixar, GET as estado, PUT as seguir } from "../route";
import { GET as seguindo } from "../../seguindo/route";

const ORIGIN = "http://localhost:3000";
const req = (path: string, method = "GET", body?: unknown) =>
  new Request(`${ORIGIN}${path}`, { method, headers: { "content-type": "application/json", origin: ORIGIN }, body: body === undefined ? undefined : JSON.stringify(body) });

beforeEach(() => {
  for (const f of Object.values(m)) f.mockReset();
  m.getAuth.mockReturnValue({});
  m.getSessionUser.mockResolvedValue({ id: "u1", name: "Ana", email: "a@x.com", image: null });
});

describe("rotas de seguir", () => {
  it("estado: seguidores e se segue, também sem sessão; perfil inválido ou inexistente, 404", async () => {
    m.followState.mockResolvedValue({ followers: 3, following: true });
    expect(await (await estado(req("/api/pessoas/seguir?u=ana-s-abc12345"))).json()).toEqual({ followers: 3, following: true });
    expect(m.followState.mock.calls[0].slice(1)).toEqual(["u1", "abc12345"]);
    m.getSessionUser.mockResolvedValue(null);
    await estado(req("/api/pessoas/seguir?u=ana-s-abc12345"));
    expect(m.followState.mock.calls[1][1]).toBeNull();
    expect((await estado(req("/api/pessoas/seguir?u=-"))).status).toBe(404);
    m.followState.mockResolvedValue(null);
    expect((await estado(req("/api/pessoas/seguir?u=ana-s-abc12345"))).status).toBe(404);
  });

  it("seguir: 204; a si mesmo 400; inexistente 404; limite 409; sem sessão 401", async () => {
    m.follow.mockResolvedValue("ok");
    expect((await seguir(req("/api/pessoas/seguir", "PUT", { u: "ana-s-abc12345" }))).status).toBe(204);
    expect(m.follow.mock.calls[0].slice(1)).toEqual(["u1", "abc12345"]);
    m.follow.mockResolvedValue("self");
    expect((await seguir(req("/api/pessoas/seguir", "PUT", { u: "ana-s-abc12345" }))).status).toBe(400);
    m.follow.mockResolvedValue("missing");
    expect((await seguir(req("/api/pessoas/seguir", "PUT", { u: "ana-s-abc12345" }))).status).toBe(404);
    m.follow.mockResolvedValue("limit");
    expect((await seguir(req("/api/pessoas/seguir", "PUT", { u: "ana-s-abc12345" }))).status).toBe(409);
    expect((await seguir(req("/api/pessoas/seguir", "PUT", { u: 5 }))).status).toBe(400);
    m.getSessionUser.mockResolvedValue(null);
    expect((await seguir(req("/api/pessoas/seguir", "PUT", { u: "ana-s-abc12345" }))).status).toBe(401);
  });

  it("deixar de seguir: 204", async () => {
    expect((await deixar(req("/api/pessoas/seguir", "DELETE", { u: "ana-s-abc12345" }))).status).toBe(204);
    expect(m.unfollow.mock.calls[0].slice(1)).toEqual(["u1", "abc12345"]);
  });

  it("seguindo: quem a pessoa segue e a atividade; sem sessão 401", async () => {
    m.getFollowing.mockResolvedValue([{ handle: "b-x", name: "B", image: null }]);
    m.getFeed.mockResolvedValue([]);
    expect(await (await seguindo(req("/api/pessoas/seguindo"))).json()).toEqual({ following: [{ handle: "b-x", name: "B", image: null }], feed: [] });
    m.getSessionUser.mockResolvedValue(null);
    expect((await seguindo(req("/api/pessoas/seguindo"))).status).toBe(401);
  });
});
