import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearGoals, goalsStore, setGoal, setShowGoalPref, showGoalStore, syncGoals } from "../metas";
import { setCloudUser } from "../nuvem";

type Call = { url: string; method: string; body: unknown };
let calls: Call[];
function stub(response: unknown) {
  calls = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, method: init?.method ?? "GET", body: init?.body ? JSON.parse(String(init.body)) : undefined });
      return new Response(JSON.stringify(response));
    }),
  );
}

beforeEach(() => {
  setCloudUser(null);
  clearGoals();
  localStorage.removeItem("gamesite:metas");
});
afterEach(() => vi.unstubAllGlobals());

describe("metas no navegador", () => {
  it("sem conta: guarda no navegador e não envia nada", () => {
    stub({});
    setGoal(2026, 24);
    expect(goalsStore.get()).toEqual({ 2026: 24 });
    expect(JSON.parse(localStorage.getItem("gamesite:metas")!)).toEqual({ v: 1, metas: { 2026: 24 } });
    setGoal(2026, null);
    expect(goalsStore.get()).toEqual({});
    expect(calls).toEqual([]);
  });

  it("valores inválidos não entram", () => {
    setGoal(2026, 0);
    setGoal(1990, 5);
    expect(goalsStore.get()).toEqual({});
  });

  it("com conta: a mudança vai para a conta", () => {
    stub({});
    setCloudUser("ana@x.com");
    setGoal(2026, 12);
    setShowGoalPref(true);
    expect(calls.map((c) => [c.method, c.url, c.body])).toEqual([
      ["PUT", "/api/conta/metas", { year: 2026, target: 12 }],
      ["PUT", "/api/conta/metas", { showGoal: true }],
    ]);
    expect(showGoalStore.get()).toBe(true);
  });

  it("primeiro login junta as metas do navegador; os seguintes trazem as da conta", async () => {
    setGoal(2027, 52);
    stub({ goals: { 2026: 24, 2027: 52 }, showGoal: true });
    await syncGoals(true);
    expect(calls[0]).toMatchObject({ method: "POST", url: "/api/conta/metas", body: { goals: { 2027: 52 } } });
    expect(goalsStore.get()).toEqual({ 2026: 24, 2027: 52 });
    expect(showGoalStore.get()).toBe(true);

    stub({ goals: { 2026: 30 }, showGoal: false });
    await syncGoals(false);
    expect(calls[0]).toMatchObject({ method: "GET", url: "/api/conta/metas" });
    expect(goalsStore.get()).toEqual({ 2026: 30 });
  });

  it("falha na rede mantém as metas do navegador", async () => {
    setGoal(2026, 10);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("rede"); }));
    await syncGoals(false);
    expect(goalsStore.get()).toEqual({ 2026: 10 });
  });
});
