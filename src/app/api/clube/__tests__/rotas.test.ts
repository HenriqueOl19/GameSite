import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  getAuth: vi.fn(), getSessionUser: vi.fn(),
  ensureClub: vi.fn(), getMyClub: vi.fn(), joinClub: vi.fn(), castVote: vi.fn(), voteResults: vi.fn(), clubHistory: vi.fn(), replaceCandidate: vi.fn(), getClubPage: vi.fn(),
  getJogosPorSlugs: vi.fn(), getCandidatosClube: vi.fn(),
}));
vi.mock("@/lib/conta/auth", () => ({ getAuth: () => m.getAuth(), getSessionUser: (r: Request) => m.getSessionUser(r) }));
vi.mock("@/lib/conta/db", () => ({ getPool: () => ({ query: vi.fn() }) }));
vi.mock("@/lib/clube/dados", () => ({
  ensureClub: (...a: unknown[]) => m.ensureClub(...a),
  getMyClub: (...a: unknown[]) => m.getMyClub(...a),
  joinClub: (...a: unknown[]) => m.joinClub(...a),
  castVote: (...a: unknown[]) => m.castVote(...a),
  voteResults: (...a: unknown[]) => m.voteResults(...a),
  clubHistory: (...a: unknown[]) => m.clubHistory(...a),
  replaceCandidate: (...a: unknown[]) => m.replaceCandidate(...a),
  getClubPage: (...a: unknown[]) => m.getClubPage(...a),
}));
vi.mock("@/lib/catalog/catalog", () => ({
  getJogosPorSlugs: (...a: unknown[]) => m.getJogosPorSlugs(...a),
  getCandidatosClube: () => m.getCandidatosClube(),
}));

import { GET as eu } from "../eu/route";
import { POST as entrar } from "../entrar/route";
import { PUT as votar } from "../voto/route";
import { GET as historico } from "../historico/route";
import { GET as adminGet, PUT as adminPut } from "../../admin/clube/route";

const ORIGIN = "http://localhost:3000";
const req = (path: string, method = "GET", body?: unknown) =>
  new Request(`${ORIGIN}${path}`, { method, headers: { "content-type": "application/json", origin: ORIGIN }, body: body === undefined ? undefined : JSON.stringify(body) });

beforeEach(() => {
  for (const f of Object.values(m)) f.mockReset();
  m.getAuth.mockReturnValue({});
  m.getSessionUser.mockResolvedValue({ id: "u1", name: "Ana", email: "admin@x.com", image: null });
  m.getMyClub.mockResolvedValue({ member: true, vote: "hades" });
  m.voteResults.mockResolvedValue({ hades: 3, tunic: 1 });
  vi.stubEnv("ADMIN_EMAILS", "admin@x.com");
});

describe("rotas do clube", () => {
  it("eu: membro, voto e o resultado só para quem votou", async () => {
    const body = await (await eu(req("/api/clube/eu"))).json();
    expect(body).toEqual({ member: true, vote: "hades", results: { hades: 3, tunic: 1 } });
    m.getMyClub.mockResolvedValue({ member: false, vote: null });
    expect(await (await eu(req("/api/clube/eu"))).json()).toEqual({ member: false, vote: null, results: null });
  });

  it("entrar: 204; sem jogo do mês, 409; sem sessão, 401", async () => {
    m.joinClub.mockResolvedValue(true);
    expect((await entrar(req("/api/clube/entrar", "POST"))).status).toBe(204);
    expect(m.ensureClub).toHaveBeenCalled();
    m.joinClub.mockResolvedValue(false);
    expect((await entrar(req("/api/clube/entrar", "POST"))).status).toBe(409);
    m.getSessionUser.mockResolvedValue(null);
    expect((await entrar(req("/api/clube/entrar", "POST"))).status).toBe(401);
  });

  it("voto: ok devolve o resultado; fechada 409; candidato inválido 400", async () => {
    m.castVote.mockResolvedValue("ok");
    const res = await votar(req("/api/clube/voto", "PUT", { slug: "hades" }));
    expect(await res.json()).toEqual({ vote: "hades", results: { hades: 3, tunic: 1 } });
    m.castVote.mockResolvedValue("closed");
    expect((await votar(req("/api/clube/voto", "PUT", { slug: "hades" }))).status).toBe(409);
    m.castVote.mockResolvedValue("invalid");
    expect((await votar(req("/api/clube/voto", "PUT", { slug: "hades" }))).status).toBe(400);
    expect((await votar(req("/api/clube/voto", "PUT", { slug: "../x" }))).status).toBe(400);
  });

  it("histórico é público", async () => {
    m.getSessionUser.mockResolvedValue(null);
    m.clubHistory.mockResolvedValue([{ month: "2027-01", slug: "celeste" }]);
    expect(await (await historico(req("/api/clube/historico"))).json()).toEqual({ games: [{ month: "2027-01", slug: "celeste" }] });
  });

  it("admin: vê os candidatos e troca um", async () => {
    m.getClubPage.mockResolvedValue({ voting: { open: true, month: "2027-02", candidates: [{ slug: "hades" }] }, month: "2027-01", game: null });
    expect((await (await adminGet(req("/api/admin/clube"))).json()).voting.month).toBe("2027-02");
    m.getJogosPorSlugs.mockResolvedValue([{ slug: "gris", name: "Gris" }]);
    m.replaceCandidate.mockResolvedValue(true);
    expect((await adminPut(req("/api/admin/clube", "PUT", { month: "2027-02", old: "hades", slug: "gris" }))).status).toBe(204);
    expect(m.replaceCandidate).toHaveBeenCalledWith(expect.anything(), "2027-02", "hades", { slug: "gris", name: "Gris" });
    m.getJogosPorSlugs.mockResolvedValue([]);
    expect((await adminPut(req("/api/admin/clube", "PUT", { month: "2027-02", old: "hades", slug: "nada" }))).status).toBe(404);
    m.getSessionUser.mockResolvedValue({ id: "u2", name: "Bia", email: "bia@x.com", image: null });
    expect((await adminGet(req("/api/admin/clube"))).status).toBe(404);
  });
});
