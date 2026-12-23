import { beforeEach, describe, expect, it, vi } from "vitest";

const getAuth = vi.fn();
const getSessionUser = vi.fn();
vi.mock("@/lib/conta/auth", () => ({ getAuth: () => getAuth(), getSessionUser: (r: Request) => getSessionUser(r) }));
vi.mock("@/lib/conta/db", () => ({ getPool: () => ({ query: vi.fn() }) }));
const dados = { getDados: vi.fn(), mergeDados: vi.fn(), saveItemDb: vi.fn(), removeItemDb: vi.fn(), recordRecentDb: vi.fn(), clearRecentDb: vi.fn() };
vi.mock("@/lib/conta/dados", () => ({
  getDados: (...a: unknown[]) => dados.getDados(...a),
  mergeDados: (...a: unknown[]) => dados.mergeDados(...a),
  saveItemDb: (...a: unknown[]) => dados.saveItemDb(...a),
  removeItemDb: (...a: unknown[]) => dados.removeItemDb(...a),
  recordRecentDb: (...a: unknown[]) => dados.recordRecentDb(...a),
  clearRecentDb: (...a: unknown[]) => dados.clearRecentDb(...a),
}));

import { GET as getConta } from "../route";
import { POST as sincronizar } from "../sincronizar/route";
import { DELETE as delLista, PUT as putLista } from "../lista/route";
import { DELETE as delVistos, POST as postVisto } from "../vistos/route";

const USER = { id: "u1", name: "Ana", email: "ana@x.com", image: null };
const game = { id: 1, slug: "hades", name: "Hades", coverUrl: null, year: 2020, rating: 90, genres: [], platformFamilies: [] };
const ORIGIN = "http://localhost:3000";
const req = (path: string, method = "GET", body?: unknown, origin: string | null = ORIGIN) =>
  new Request(`${ORIGIN}${path}`, {
    method,
    headers: { "content-type": "application/json", ...(origin ? { origin } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

beforeEach(() => {
  getAuth.mockReset().mockReturnValue({});
  getSessionUser.mockReset().mockResolvedValue(USER);
  for (const f of Object.values(dados)) f.mockReset();
  dados.getDados.mockResolvedValue({ lista: [], vistos: [] });
  dados.mergeDados.mockResolvedValue({ lista: [{ ...game, status: "quero", addedAt: 1 }], vistos: [] });
  vi.stubEnv("GOOGLE_CLIENT_ID", "g");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "gs");
  vi.stubEnv("DISCORD_CLIENT_ID", "");
});

describe("GET /api/conta", () => {
  it("conta desligada", async () => {
    getAuth.mockReturnValue(null);
    expect(await (await getConta(req("/api/conta"))).json()).toEqual({ enabled: false });
  });

  it("sem sessão: ligada, com os provedores", async () => {
    getSessionUser.mockResolvedValue(null);
    const res = await getConta(req("/api/conta"));
    expect(await res.json()).toEqual({ enabled: true, providers: ["google"], user: null });
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("com sessão: usuário e dados", async () => {
    const body = await (await getConta(req("/api/conta"))).json();
    expect(body.user).toEqual({ name: "Ana", email: "ana@x.com", image: null, handle: "ana-u1" });
    expect(body.dados).toEqual({ lista: [], vistos: [] });
    expect(dados.getDados.mock.calls[0][1]).toBe("u1");
  });
});

describe("mudanças da conta", () => {
  it("sem sessão: 401", async () => {
    getSessionUser.mockResolvedValue(null);
    expect((await putLista(req("/api/conta/lista", "PUT", { ...game, status: "quero", addedAt: 1 }))).status).toBe(401);
  });

  it("de outro site: 403", async () => {
    expect((await putLista(req("/api/conta/lista", "PUT", { ...game, status: "quero", addedAt: 1 }, "https://mal.example"))).status).toBe(403);
    expect((await delVistos(req("/api/conta/vistos", "DELETE", undefined, null))).status).toBe(403);
    expect(dados.saveItemDb).not.toHaveBeenCalled();
  });

  it("sincronizar junta o navegador e devolve tudo; itens inválidos ficam de fora", async () => {
    const res = await sincronizar(req("/api/conta/sincronizar", "POST", { lista: [{ ...game, status: "quero", addedAt: 1 }, { slug: "x" }], vistos: "nada" }));
    expect(res.status).toBe(200);
    expect(dados.mergeDados.mock.calls[0][2]).toEqual({ lista: [{ ...game, status: "quero", addedAt: 1 }], vistos: [] });
    expect((await res.json()).lista).toHaveLength(1);
  });

  it("salvar e remover item da lista", async () => {
    expect((await putLista(req("/api/conta/lista", "PUT", { ...game, status: "desejo", addedAt: 5, target: 4990 }))).status).toBe(204);
    expect(dados.saveItemDb.mock.calls[0][2]).toMatchObject({ slug: "hades", status: "desejo", target: 4990 });
    expect((await putLista(req("/api/conta/lista", "PUT", { slug: "x" }))).status).toBe(400);
    expect((await delLista(req("/api/conta/lista?jogo=hades", "DELETE"))).status).toBe(204);
    expect(dados.removeItemDb.mock.calls[0][2]).toBe("hades");
    expect((await delLista(req("/api/conta/lista?jogo=Mau Slug", "DELETE"))).status).toBe(400);
  });

  it("registrar e limpar vistos", async () => {
    expect((await postVisto(req("/api/conta/vistos", "POST", { ...game, viewedAt: 9 }))).status).toBe(204);
    expect(dados.recordRecentDb.mock.calls[0][2]).toMatchObject({ slug: "hades", viewedAt: 9 });
    expect((await delVistos(req("/api/conta/vistos", "DELETE"))).status).toBe(204);
    expect(dados.clearRecentDb).toHaveBeenCalled();
  });

  it("banco fora do ar: 503", async () => {
    dados.saveItemDb.mockRejectedValue(new Error("db"));
    expect((await putLista(req("/api/conta/lista", "PUT", { ...game, status: "quero", addedAt: 1 }))).status).toBe(503);
  });
});
