import { beforeEach, describe, expect, it, vi } from "vitest";

const getAuth = vi.fn();
const getSessionUser = vi.fn();
vi.mock("@/lib/conta/auth", () => ({ getAuth: () => getAuth(), getSessionUser: (r: Request) => getSessionUser(r) }));
vi.mock("@/lib/conta/db", () => ({ getPool: () => ({ query: vi.fn() }) }));
const d = vi.hoisted(() => ({ listHidden: vi.fn(), restoreReview: vi.fn(), adminDeleteReview: vi.fn() }));
vi.mock("@/lib/avaliacoes/dados", () => ({
  listHidden: (...a: unknown[]) => d.listHidden(...a),
  restoreReview: (...a: unknown[]) => d.restoreReview(...a),
  adminDeleteReview: (...a: unknown[]) => d.adminDeleteReview(...a),
}));

import { DELETE, GET, POST } from "../avaliacoes/route";

const ORIGIN = "http://localhost:3000";
const req = (path: string, method = "GET", body?: unknown) =>
  new Request(`${ORIGIN}${path}`, { method, headers: { origin: ORIGIN }, body: body === undefined ? undefined : JSON.stringify(body) });
const HIDDEN = [{ id: 3, slug: "hades", gameName: "Hades", stars: 1, body: "x", reports: 3, createdAt: 1 }];

beforeEach(() => {
  getAuth.mockReset().mockReturnValue({});
  getSessionUser.mockReset().mockResolvedValue({ id: "u1", name: "Dono", email: "dono@site.com", image: null });
  for (const f of Object.values(d)) f.mockReset();
  d.listHidden.mockResolvedValue(HIDDEN);
  vi.stubEnv("ADMIN_EMAILS", "Dono@Site.com");
});

describe("/api/admin/avaliacoes", () => {
  it("admin lista, restaura e apaga", async () => {
    expect(await (await GET(req("/api/admin/avaliacoes"))).json()).toEqual({ hidden: HIDDEN });
    expect((await POST(req("/api/admin/avaliacoes", "POST", { id: 3 }))).status).toBe(204);
    expect(d.restoreReview).toHaveBeenCalledWith(expect.anything(), 3);
    expect((await DELETE(req("/api/admin/avaliacoes?id=3", "DELETE"))).status).toBe(204);
    expect(d.adminDeleteReview).toHaveBeenCalledWith(expect.anything(), 3);
    expect((await DELETE(req("/api/admin/avaliacoes?id=x", "DELETE"))).status).toBe(400);
  });

  it("não admin ou lista vazia: 404", async () => {
    getSessionUser.mockResolvedValue({ id: "u2", name: "Ana", email: "ana@x.com", image: null });
    expect((await GET(req("/api/admin/avaliacoes"))).status).toBe(404);
    expect((await POST(req("/api/admin/avaliacoes", "POST", { id: 3 }))).status).toBe(404);
    getSessionUser.mockResolvedValue({ id: "u1", name: "Dono", email: "dono@site.com", image: null });
    vi.stubEnv("ADMIN_EMAILS", "");
    expect((await GET(req("/api/admin/avaliacoes"))).status).toBe(404);
    expect(d.restoreReview).not.toHaveBeenCalled();
  });

  it("sem sessão: 401", async () => {
    getSessionUser.mockResolvedValue(null);
    expect((await GET(req("/api/admin/avaliacoes"))).status).toBe(401);
  });
});
