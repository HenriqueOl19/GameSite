import { beforeEach, describe, expect, it, vi } from "vitest";

const pool = vi.hoisted(() => ({ value: {} as unknown }));
vi.mock("@/lib/conta/db", () => ({ getPool: () => pool.value }));
const h = vi.hoisted(() => ({ getHistory: vi.fn(), lowestNowFor: vi.fn(), collect: vi.fn(), target: vi.fn(), release: vi.fn(), prune: vi.fn(), taste: vi.fn() }));
vi.mock("@/lib/avisos/diario", () => ({ targetAlerts: (...a: unknown[]) => h.target(...a), releaseAlerts: (...a: unknown[]) => h.release(...a) }));
vi.mock("@/lib/avisos/dados", () => ({ pruneNotices: (...a: unknown[]) => h.prune(...a) }));
vi.mock("@/lib/avisos/gosto", () => ({ tasteAlerts: (...a: unknown[]) => h.taste(...a) }));
vi.mock("@/lib/catalog/catalog", () => ({ getLancadosEntre: vi.fn(), getLancamentosDosEstilos: vi.fn() }));
vi.mock("@/lib/precos/historico", async (orig) => ({
  ...(await orig<typeof import("@/lib/precos/historico")>()),
  getHistory: (...a: unknown[]) => h.getHistory(...a),
  lowestNowFor: (...a: unknown[]) => h.lowestNowFor(...a),
}));
vi.mock("@/lib/precos/coleta", () => ({ collectDaily: (...a: unknown[]) => h.collect(...a) }));
vi.mock("@/lib/precos/coletaDeps", () => ({ realDeps: () => ({ now: () => 0 }) }));

import { GET as historico } from "../precos/historico/route";
import { GET as minimos } from "../precos/minimos/route";
import { GET as cron } from "../cron/precos/route";

const req = (path: string, headers: Record<string, string> = {}) => new Request(`http://localhost${path}`, { headers });
const POINTS = [
  { store: "steam", day: "2026-12-10", final: 4999, initial: 9999 },
  { store: "steam", day: "2026-12-20", final: 9999, initial: 9999 },
];

beforeEach(() => {
  pool.value = {};
  for (const f of Object.values(h)) f.mockReset();
  delete process.env.CRON_SECRET;
});

describe("GET /api/precos/historico", () => {
  it("pontos, primeiro dia e resumo, com cache", async () => {
    h.getHistory.mockResolvedValue({ since: "2026-12-10", points: POINTS });
    const res = await historico(req("/api/precos/historico?jogo=hades"));
    const body = await res.json();
    expect(body.since).toBe("2026-12-10");
    expect(body.points).toEqual(POINTS);
    expect(body.summary).toMatchObject({ days: 2, lowest: { final: 4999, store: "steam", day: "2026-12-10" }, usual: 9999, lowestNow: false });
    expect(res.headers.get("Cache-Control")).toContain("s-maxage=3600");
  });
  it("slug inválido 400; sem banco: vazio", async () => {
    expect((await historico(req("/api/precos/historico?jogo=A%20B"))).status).toBe(400);
    pool.value = null;
    expect(await (await historico(req("/api/precos/historico?jogo=hades"))).json()).toEqual({ since: null, points: [], summary: null });
  });
});

describe("GET /api/precos/minimos", () => {
  it("jogos no menor preço de 90 dias", async () => {
    h.lowestNowFor.mockResolvedValue(["hades"]);
    expect(await (await minimos(req("/api/precos/minimos?jogos=hades,celeste,X%20Y"))).json()).toEqual({ slugs: ["hades"] });
    expect(h.lowestNowFor).toHaveBeenCalledWith(expect.anything(), ["hades", "celeste"], expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));
  });
  it("sem banco ou sem jogos: lista vazia", async () => {
    expect(await (await minimos(req("/api/precos/minimos?jogos="))).json()).toEqual({ slugs: [] });
    pool.value = null;
    expect(await (await minimos(req("/api/precos/minimos?jogos=hades"))).json()).toEqual({ slugs: [] });
  });
});

describe("GET /api/cron/precos", () => {
  it("sem CRON_SECRET: 503; senha errada ou ausente: 401", async () => {
    expect((await cron(req("/api/cron/precos"))).status).toBe(503);
    process.env.CRON_SECRET = "segredo";
    expect((await cron(req("/api/cron/precos"))).status).toBe(401);
    expect((await cron(req("/api/cron/precos", { authorization: "Bearer outro" }))).status).toBe(401);
    expect(h.collect).not.toHaveBeenCalled();
  });
  it("com a senha certa roda a coleta, depois os avisos, e devolve o resumo", async () => {
    process.env.CRON_SECRET = "segredo";
    h.collect.mockResolvedValue({ seeded: 3, checked: 10, pruned: 0, remaining: 0 });
    h.target.mockResolvedValue(2);
    h.release.mockResolvedValue(1);
    h.taste.mockResolvedValue(5);
    h.prune.mockResolvedValue(4);
    const res = await cron(req("/api/cron/precos", { authorization: "Bearer segredo" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ seeded: 3, checked: 10, pruned: 0, remaining: 0, avisos: { alvo: 2, lancamentos: 1, gosto: 5, apagados: 4 } });
    expect(h.collect.mock.calls[0][2].deadline).toBe(200_000);
  });
  it("uma falha nos avisos não derruba a resposta da coleta", async () => {
    process.env.CRON_SECRET = "segredo";
    h.collect.mockResolvedValue({ seeded: 0, checked: 0, pruned: 0, remaining: 0 });
    h.target.mockRejectedValue(new Error("x"));
    h.release.mockResolvedValue(1);
    h.taste.mockRejectedValue(new Error("igdb"));
    h.prune.mockResolvedValue(0);
    const body = await (await cron(req("/api/cron/precos", { authorization: "Bearer segredo" }))).json();
    expect(body.avisos).toEqual({ alvo: null, lancamentos: 1, gosto: null, apagados: 0 });
  });
  it("sem banco: 503", async () => {
    process.env.CRON_SECRET = "segredo";
    pool.value = null;
    expect((await cron(req("/api/cron/precos", { authorization: "Bearer segredo" }))).status).toBe(503);
  });
});
