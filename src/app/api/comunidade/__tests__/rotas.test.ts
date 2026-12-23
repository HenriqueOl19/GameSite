import { beforeEach, describe, expect, it, vi } from "vitest";

const getAuth = vi.fn();
const getSessionUser = vi.fn();
vi.mock("@/lib/conta/auth", () => ({ getAuth: () => getAuth(), getSessionUser: (r: Request) => getSessionUser(r) }));
vi.mock("@/lib/conta/db", () => ({ getPool: () => ({ query: vi.fn() }) }));
const c = vi.hoisted(() => ({ setHelpful: vi.fn(), setSolution: vi.fn(), getProfile: vi.fn(), getShowList: vi.fn(), setShowList: vi.fn() }));
vi.mock("@/lib/comunidade/util", () => ({ setHelpful: (...a: unknown[]) => c.setHelpful(...a) }));
vi.mock("@/lib/forum/dados", () => ({ setSolution: (...a: unknown[]) => c.setSolution(...a) }));
vi.mock("@/lib/comunidade/perfil", () => ({
  getProfile: (...a: unknown[]) => c.getProfile(...a),
  getShowList: (...a: unknown[]) => c.getShowList(...a),
  setShowList: (...a: unknown[]) => c.setShowList(...a),
}));

import { POST as util } from "../../util/route";
import { POST as solucao } from "../../forum/solucao/route";
import { GET as perfil } from "../../perfil/route";
import { GET as verConfig, PUT as salvarConfig } from "../../perfil/config/route";

const USER = { id: "u1abcdefgh", name: "Ana Souza", email: "ana@x.com", image: null };
const ORIGIN = "http://localhost:3000";
const req = (path: string, method = "GET", body?: unknown) =>
  new Request(`${ORIGIN}${path}`, { method, headers: { "content-type": "application/json", origin: ORIGIN }, body: body === undefined ? undefined : JSON.stringify(body) });

beforeEach(() => {
  getAuth.mockReset().mockReturnValue({});
  getSessionUser.mockReset().mockResolvedValue(USER);
  for (const fn of Object.values(c)) fn.mockReset();
});

describe("POST /api/util", () => {
  it("liga e desliga o voto", async () => {
    c.setHelpful.mockResolvedValue({ count: 3, voted: true });
    const res = await util(req("/api/util", "POST", { tipo: "review", id: 7, on: true }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ count: 3, voted: true });
    expect(c.setHelpful).toHaveBeenCalledWith(expect.anything(), "u1abcdefgh", "review", 7, true);
  });
  it("próprio 403, inexistente 404, inválido 400, sem sessão 401", async () => {
    c.setHelpful.mockResolvedValueOnce("own");
    expect((await util(req("/api/util", "POST", { tipo: "reply", id: 7, on: true }))).status).toBe(403);
    c.setHelpful.mockResolvedValueOnce("missing");
    expect((await util(req("/api/util", "POST", { tipo: "reply", id: 7, on: false }))).status).toBe(404);
    expect((await util(req("/api/util", "POST", { tipo: "topic", id: 7, on: true }))).status).toBe(400);
    expect((await util(req("/api/util", "POST", { tipo: "review", id: 7 }))).status).toBe(400);
    getSessionUser.mockResolvedValueOnce(null);
    expect((await util(req("/api/util", "POST", { tipo: "review", id: 7, on: true }))).status).toBe(401);
  });
});

describe("POST /api/forum/solucao", () => {
  it("marca e desmarca", async () => {
    c.setSolution.mockResolvedValue("ok");
    expect((await solucao(req("/api/forum/solucao", "POST", { topico: 4, resposta: 9 }))).status).toBe(204);
    expect(c.setSolution).toHaveBeenCalledWith(expect.anything(), "u1abcdefgh", 4, 9);
    expect((await solucao(req("/api/forum/solucao", "POST", { topico: 4, resposta: null }))).status).toBe(204);
    expect(c.setSolution).toHaveBeenLastCalledWith(expect.anything(), "u1abcdefgh", 4, null);
  });
  it("não é o autor 403, não existe 404, inválido 400", async () => {
    c.setSolution.mockResolvedValueOnce("forbidden");
    expect((await solucao(req("/api/forum/solucao", "POST", { topico: 4, resposta: 9 }))).status).toBe(403);
    c.setSolution.mockResolvedValueOnce("missing");
    expect((await solucao(req("/api/forum/solucao", "POST", { topico: 4, resposta: 9 }))).status).toBe(404);
    expect((await solucao(req("/api/forum/solucao", "POST", { topico: "x", resposta: 9 }))).status).toBe(400);
    expect((await solucao(req("/api/forum/solucao", "POST", { topico: 4, resposta: "9" }))).status).toBe(400);
  });
});

describe("GET /api/perfil", () => {
  const PROFILE = { handle: "ana-s-u1abcdef", name: "Ana S.", image: null, memberSince: 1, reviews: [], topics: [], list: null };
  it("busca pelo código do handle, aberto a todos", async () => {
    getSessionUser.mockResolvedValue(null);
    c.getProfile.mockResolvedValue(PROFILE);
    const res = await perfil(req("/api/perfil?u=ana-s-u1abcdef"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ enabled: true, profile: PROFILE });
    expect(c.getProfile).toHaveBeenCalledWith(expect.anything(), "u1abcdef");
  });
  it("não existe 404; código inválido 404 sem consultar", async () => {
    c.getProfile.mockResolvedValueOnce(null);
    expect((await perfil(req("/api/perfil?u=ana-s-zzzz"))).status).toBe(404);
    expect((await perfil(req("/api/perfil?u=ANA%20%25"))).status).toBe(404);
    expect(c.getProfile).toHaveBeenCalledTimes(1);
  });
  it("conta desligada: enabled false", async () => {
    getAuth.mockReturnValue(null);
    expect(await (await perfil(req("/api/perfil?u=ana-s-u1abcdef"))).json()).toEqual({ enabled: false, profile: null });
  });
});

describe("/api/perfil/config", () => {
  it("lê e salva a opção de mostrar a lista, com o handle", async () => {
    c.getShowList.mockResolvedValue(false);
    expect(await (await verConfig(req("/api/perfil/config"))).json()).toEqual({ showList: false, handle: "ana-s-u1abcdef" });
    const res = await salvarConfig(req("/api/perfil/config", "PUT", { showList: true }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ showList: true, handle: "ana-s-u1abcdef" });
    expect(c.setShowList).toHaveBeenCalledWith(expect.anything(), "u1abcdefgh", true);
    expect((await salvarConfig(req("/api/perfil/config", "PUT", { showList: "sim" }))).status).toBe(400);
  });
});
