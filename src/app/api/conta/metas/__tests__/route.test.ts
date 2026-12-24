import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ getAuth: vi.fn(), getSessionUser: vi.fn(), getGoals: vi.fn(), setGoalDb: vi.fn(), setShowGoal: vi.fn(), mergeGoals: vi.fn() }));
vi.mock("@/lib/conta/auth", () => ({ getAuth: () => m.getAuth(), getSessionUser: (r: Request) => m.getSessionUser(r) }));
vi.mock("@/lib/conta/db", () => ({ getPool: () => ({ query: vi.fn() }) }));
vi.mock("@/lib/metas/dados", () => ({
  getGoals: (...a: unknown[]) => m.getGoals(...a),
  setGoalDb: (...a: unknown[]) => m.setGoalDb(...a),
  setShowGoal: (...a: unknown[]) => m.setShowGoal(...a),
  mergeGoals: (...a: unknown[]) => m.mergeGoals(...a),
}));

import { GET, POST, PUT } from "../route";

const ORIGIN = "http://localhost:3000";
const req = (method: string, body?: unknown) =>
  new Request(`${ORIGIN}/api/conta/metas`, { method, headers: { "content-type": "application/json", origin: ORIGIN }, body: body === undefined ? undefined : JSON.stringify(body) });

beforeEach(() => {
  for (const f of Object.values(m)) f.mockReset();
  m.getAuth.mockReturnValue({});
  m.getSessionUser.mockResolvedValue({ id: "u1", name: "Ana", email: "a@x.com", image: null });
  m.getGoals.mockResolvedValue({ goals: { 2026: 24 }, showGoal: false });
  m.mergeGoals.mockResolvedValue({ goals: { 2026: 24, 2027: 12 }, showGoal: false });
});

describe("/api/conta/metas", () => {
  it("GET devolve as metas da conta; sem sessão, 401", async () => {
    expect(await (await GET(req("GET"))).json()).toEqual({ goals: { 2026: 24 }, showGoal: false });
    m.getSessionUser.mockResolvedValue(null);
    expect((await GET(req("GET"))).status).toBe(401);
  });

  it("PUT troca ou apaga a meta de um ano e liga mostrar no perfil", async () => {
    expect((await PUT(req("PUT", { year: 2026, target: 30 }))).status).toBe(200);
    expect(m.setGoalDb).toHaveBeenCalledWith(expect.anything(), "u1", 2026, 30);
    await PUT(req("PUT", { year: 2026, target: null }));
    expect(m.setGoalDb).toHaveBeenLastCalledWith(expect.anything(), "u1", 2026, null);
    await PUT(req("PUT", { showGoal: true }));
    expect(m.setShowGoal).toHaveBeenCalledWith(expect.anything(), "u1", true);
  });

  it("PUT recusa ano ou meta fora da faixa", async () => {
    expect((await PUT(req("PUT", { year: 1990, target: 3 }))).status).toBe(400);
    expect((await PUT(req("PUT", { year: 2026, target: 0 }))).status).toBe(400);
    expect((await PUT(req("PUT", {}))).status).toBe(400);
    expect(m.setGoalDb).not.toHaveBeenCalled();
  });

  it("POST junta as metas do navegador", async () => {
    const res = await POST(req("POST", { goals: { 2027: 12, 1990: 3 } }));
    expect(await res.json()).toEqual({ goals: { 2026: 24, 2027: 12 }, showGoal: false });
    expect(m.mergeGoals).toHaveBeenCalledWith(expect.anything(), "u1", { 2027: 12 });
  });
});
