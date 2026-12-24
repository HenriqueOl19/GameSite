import { beforeEach, describe, expect, it, vi } from "vitest";

const getAuth = vi.fn();
const getSessionUser = vi.fn();
vi.mock("@/lib/conta/auth", () => ({ getAuth: () => getAuth(), getSessionUser: (r: Request) => getSessionUser(r) }));
vi.mock("@/lib/conta/db", () => ({ getPool: () => ({ query: vi.fn() }) }));
const d = vi.hoisted(() => ({ follow: vi.fn(), unfollow: vi.fn(), isFollowing: vi.fn(), listFollows: vi.fn(), getJogo: vi.fn() }));
vi.mock("@/lib/avisos/seguir", () => ({
  follow: (...a: unknown[]) => d.follow(...a),
  unfollow: (...a: unknown[]) => d.unfollow(...a),
  isFollowing: (...a: unknown[]) => d.isFollowing(...a),
  listFollows: (...a: unknown[]) => d.listFollows(...a),
}));
vi.mock("@/lib/catalog/catalog", () => ({ getJogo: (...a: unknown[]) => d.getJogo(...a) }));

import { GET, PUT } from "../route";

const ORIGIN = "http://localhost:3000";
const req = (path: string, method = "GET", body?: unknown) =>
  new Request(`${ORIGIN}${path}`, { method, headers: { origin: ORIGIN }, body: body === undefined ? undefined : JSON.stringify(body) });

beforeEach(() => {
  getAuth.mockReset().mockReturnValue({});
  getSessionUser.mockReset().mockResolvedValue({ id: "u1", name: "Ana", email: "a@x.com", image: null });
  for (const f of Object.values(d)) f.mockReset();
});

describe("/api/seguir", () => {
  it("diz se segue um jogo e lista os seguidos", async () => {
    d.isFollowing.mockResolvedValue(true);
    expect(await (await GET(req("/api/seguir?jogo=hades-ii"))).json()).toEqual({ following: true });
    d.listFollows.mockResolvedValue([{ slug: "hades-ii", name: "Hades II", coverUrl: null }]);
    expect(await (await GET(req("/api/seguir"))).json()).toEqual({ follows: [{ slug: "hades-ii", name: "Hades II", coverUrl: null }] });
    expect((await GET(req("/api/seguir?jogo=A%20B"))).status).toBe(400);
  });

  it("segue confirmando o jogo no catálogo", async () => {
    d.getJogo.mockResolvedValue({ slug: "hades-ii", name: "Hades II", coverUrl: "https://img/h.jpg" });
    expect(await (await PUT(req("/api/seguir", "PUT", { jogo: "hades-ii", on: true }))).json()).toEqual({ following: true });
    expect(d.follow).toHaveBeenCalledWith(expect.anything(), "u1", { slug: "hades-ii", name: "Hades II", coverUrl: "https://img/h.jpg" });
  });

  it("jogo inexistente: 404 sem gravar", async () => {
    d.getJogo.mockResolvedValue(null);
    expect((await PUT(req("/api/seguir", "PUT", { jogo: "nao-existe", on: true }))).status).toBe(404);
    expect(d.follow).not.toHaveBeenCalled();
  });

  it("deixa de seguir sem consultar o catálogo", async () => {
    expect(await (await PUT(req("/api/seguir", "PUT", { jogo: "hades-ii", on: false }))).json()).toEqual({ following: false });
    expect(d.unfollow).toHaveBeenCalledWith(expect.anything(), "u1", "hades-ii");
    expect(d.getJogo).not.toHaveBeenCalled();
  });

  it("dado inválido 400; sem sessão 401", async () => {
    expect((await PUT(req("/api/seguir", "PUT", { jogo: "hades-ii" }))).status).toBe(400);
    getSessionUser.mockResolvedValue(null);
    expect((await GET(req("/api/seguir"))).status).toBe(401);
  });
});
