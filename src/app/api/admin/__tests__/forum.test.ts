import { beforeEach, describe, expect, it, vi } from "vitest";

const getAuth = vi.fn();
const getSessionUser = vi.fn();
vi.mock("@/lib/conta/auth", () => ({ getAuth: () => getAuth(), getSessionUser: (r: Request) => getSessionUser(r) }));
vi.mock("@/lib/conta/db", () => ({ getPool: () => ({ query: vi.fn() }) }));
const d = vi.hoisted(() => ({ listHiddenForum: vi.fn(), restoreForum: vi.fn(), adminDeleteForum: vi.fn() }));
vi.mock("@/lib/forum/dados", () => ({
  listHiddenForum: (...a: unknown[]) => d.listHiddenForum(...a),
  restoreForum: (...a: unknown[]) => d.restoreForum(...a),
  adminDeleteForum: (...a: unknown[]) => d.adminDeleteForum(...a),
}));

import { DELETE, GET, POST } from "../forum/route";

const ORIGIN = "http://localhost:3000";
const req = (path: string, method = "GET", body?: unknown) =>
  new Request(`${ORIGIN}${path}`, { method, headers: { origin: ORIGIN }, body: body === undefined ? undefined : JSON.stringify(body) });
const HIDDEN = [{ kind: "reply", id: 9, topicId: 4, slug: "hades", gameName: "Hades", title: "Chefe", excerpt: "x", reports: 3, createdAt: 1 }];

beforeEach(() => {
  getAuth.mockReset().mockReturnValue({});
  getSessionUser.mockReset().mockResolvedValue({ id: "u1", name: "Dono", email: "dono@site.com", image: null });
  for (const f of Object.values(d)) f.mockReset();
  d.listHiddenForum.mockResolvedValue(HIDDEN);
  vi.stubEnv("ADMIN_EMAILS", "dono@site.com");
});

describe("/api/admin/forum", () => {
  it("admin lista, restaura e apaga", async () => {
    expect(await (await GET(req("/api/admin/forum"))).json()).toEqual({ hidden: HIDDEN });
    expect((await POST(req("/api/admin/forum", "POST", { kind: "reply", id: 9 }))).status).toBe(204);
    expect(d.restoreForum).toHaveBeenCalledWith(expect.anything(), "reply", 9);
    expect((await DELETE(req("/api/admin/forum?kind=topic&id=4", "DELETE"))).status).toBe(204);
    expect(d.adminDeleteForum).toHaveBeenCalledWith(expect.anything(), "topic", 4);
    expect((await DELETE(req("/api/admin/forum?kind=x&id=4", "DELETE"))).status).toBe(400);
    expect((await POST(req("/api/admin/forum", "POST", { kind: "reply", id: 0 }))).status).toBe(400);
  });
  it("não admin: 404", async () => {
    getSessionUser.mockResolvedValue({ id: "u2", name: "Ana", email: "ana@x.com", image: null });
    expect((await GET(req("/api/admin/forum"))).status).toBe(404);
    expect((await DELETE(req("/api/admin/forum?kind=topic&id=4", "DELETE"))).status).toBe(404);
    expect(d.adminDeleteForum).not.toHaveBeenCalled();
  });
});
