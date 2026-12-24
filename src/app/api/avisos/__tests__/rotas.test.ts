import { beforeEach, describe, expect, it, vi } from "vitest";

const getAuth = vi.fn();
const getSessionUser = vi.fn();
vi.mock("@/lib/conta/auth", () => ({ getAuth: () => getAuth(), getSessionUser: (r: Request) => getSessionUser(r) }));
vi.mock("@/lib/conta/db", () => ({ getPool: () => ({ query: vi.fn() }) }));
const d = vi.hoisted(() => ({ listNotices: vi.fn(), markRead: vi.fn() }));
vi.mock("@/lib/avisos/dados", () => ({
  listNotices: (...a: unknown[]) => d.listNotices(...a),
  markRead: (...a: unknown[]) => d.markRead(...a),
}));

import { GET } from "../route";
import { POST } from "../lidos/route";

const ORIGIN = "http://localhost:3000";
const req = (path: string, method = "GET", body?: unknown) =>
  new Request(`${ORIGIN}${path}`, { method, headers: { origin: ORIGIN }, body: body === undefined ? undefined : JSON.stringify(body) });

beforeEach(() => {
  getAuth.mockReset().mockReturnValue({});
  getSessionUser.mockReset().mockResolvedValue({ id: "u1", name: "Ana", email: "a@x.com", image: null });
  for (const f of Object.values(d)) f.mockReset();
  d.listNotices.mockResolvedValue({ items: [{ id: 1 }], unread: 1 });
});

describe("/api/avisos", () => {
  it("lista os 20 últimos por padrão e até 100", async () => {
    const res = await GET(req("/api/avisos"));
    expect(await res.json()).toEqual({ items: [{ id: 1 }], unread: 1 });
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(d.listNotices).toHaveBeenLastCalledWith(expect.anything(), "u1", 20);
    await GET(req("/api/avisos?limite=500"));
    expect(d.listNotices).toHaveBeenLastCalledWith(expect.anything(), "u1", 100);
    await GET(req("/api/avisos?limite=abc"));
    expect(d.listNotices).toHaveBeenLastCalledWith(expect.anything(), "u1", 20);
  });

  it("sem sessão: 401", async () => {
    getSessionUser.mockResolvedValue(null);
    expect((await GET(req("/api/avisos"))).status).toBe(401);
    expect((await POST(req("/api/avisos/lidos", "POST", {}))).status).toBe(401);
  });

  it("marca um ou todos como lidos", async () => {
    expect((await POST(req("/api/avisos/lidos", "POST", { id: 7 }))).status).toBe(204);
    expect(d.markRead).toHaveBeenLastCalledWith(expect.anything(), "u1", 7);
    expect((await POST(req("/api/avisos/lidos", "POST", {}))).status).toBe(204);
    expect(d.markRead).toHaveBeenLastCalledWith(expect.anything(), "u1", undefined);
    expect((await POST(req("/api/avisos/lidos", "POST", { id: "x" }))).status).toBe(400);
  });
});
