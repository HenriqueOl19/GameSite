import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameSummary } from "@/lib/catalog/types";

const m = vi.hoisted(() => ({ todayPuzzle: vi.fn(), dayStats: vi.fn(), recordResult: vi.fn() }));
vi.mock("@/lib/conta/auth", () => ({ getAuth: () => null, getSessionUser: async () => null }));
vi.mock("@/lib/conta/db", () => ({ getPool: () => ({ query: vi.fn() }) }));
vi.mock("@/lib/desafio/hoje", () => ({ todayPuzzle: (...a: unknown[]) => m.todayPuzzle(...a) }));
vi.mock("@/lib/desafio/dados", () => ({ dayStats: (...a: unknown[]) => m.dayStats(...a), recordResult: (...a: unknown[]) => m.recordResult(...a) }));

import { GET } from "../route";
import { POST as palpite } from "../palpite/route";
import { POST as resultado } from "../resultado/route";

const ORIGIN = "http://localhost:3000";
const post = (path: string, body: unknown, origin = ORIGIN) =>
  new Request(`${ORIGIN}${path}`, { method: "POST", headers: { "content-type": "application/json", origin }, body: JSON.stringify(body) });
const GAME: GameSummary = { id: 1, slug: "hollow-knight", name: "Hollow Knight", coverUrl: "https://img/hk.jpg", year: 2017, rating: 90, genres: ["Plataforma", "Aventura", "Indie", "RPG"], platformFamilies: [] };
const DAY = "2026-12-26";

beforeEach(() => {
  for (const f of Object.values(m)) f.mockReset();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-26T15:00:00Z"));
  m.todayPuzzle.mockResolvedValue({ day: DAY, number: 1, game: GAME });
  m.dayStats.mockResolvedValue({ played: 2, solved: 1, distribution: [0, 1, 0, 0, 0, 0] });
});

describe("rotas do desafio", () => {
  it("hoje: capa, dicas e contagens, sem o nome do jogo", async () => {
    const body = await (await GET()).json();
    expect(body).toEqual({ day: DAY, number: 1, image: "https://img/hk.jpg", hints: { year: 2017, genres: ["Plataforma", "Aventura", "Indie"] }, stats: { played: 2, solved: 1, distribution: [0, 1, 0, 0, 0, 0] } });
    expect(JSON.stringify(body)).not.toContain("Hollow");
  });

  it("hoje: catálogo fora, 503", async () => {
    m.todayPuzzle.mockRejectedValue(new Error("igdb"));
    expect((await GET()).status).toBe(503);
  });

  it("palpite errado não revela; certo e desistir revelam", async () => {
    expect(await (await palpite(post("/api/desafio/palpite", { dia: DAY, slug: "celeste", nome: "Celeste" }))).json()).toEqual({ correct: false });
    const ok = await (await palpite(post("/api/desafio/palpite", { dia: DAY, slug: "hollow-knight", nome: "Hollow Knight" }))).json();
    expect(ok).toEqual({ correct: true, answer: { slug: "hollow-knight", name: "Hollow Knight", coverUrl: "https://img/hk.jpg", year: 2017 } });
    expect((await (await palpite(post("/api/desafio/palpite", { dia: DAY, desistir: true }))).json()).answer.name).toBe("Hollow Knight");
  });

  it("palpite inválido 400; dia que já passou 409", async () => {
    expect((await palpite(post("/api/desafio/palpite", { dia: DAY, slug: "../x", nome: "x" }))).status).toBe(400);
    expect((await palpite(post("/api/desafio/palpite", { dia: "ontem", slug: "a", nome: "a" }))).status).toBe(400);
    expect((await palpite(post("/api/desafio/palpite", { dia: "2026-12-25", slug: "a", nome: "a" }))).status).toBe(409);
  });

  it("resultado: conta e devolve 204; inválido 400; outro site 403; outro dia 409", async () => {
    expect((await resultado(post("/api/desafio/resultado", { dia: DAY, tentativas: 3 }))).status).toBe(204);
    expect(m.recordResult.mock.calls[0].slice(1)).toEqual([DAY, 3]);
    expect((await resultado(post("/api/desafio/resultado", { dia: DAY, tentativas: 7 }))).status).toBe(400);
    expect((await resultado(post("/api/desafio/resultado", { dia: DAY, tentativas: 2 }, "https://mau.site"))).status).toBe(403);
    expect((await resultado(post("/api/desafio/resultado", { dia: "2026-12-25", tentativas: 2 }))).status).toBe(409);
  });
});
