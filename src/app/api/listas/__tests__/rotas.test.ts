import { beforeEach, describe, expect, it, vi } from "vitest";

const getAuth = vi.fn();
const getSessionUser = vi.fn();
vi.mock("@/lib/conta/auth", () => ({ getAuth: () => getAuth(), getSessionUser: (r: Request) => getSessionUser(r) }));
vi.mock("@/lib/conta/db", () => ({ getPool: () => ({ query: vi.fn() }) }));
const revalidatePath = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath: (...a: unknown[]) => revalidatePath(...a) }));
const d = vi.hoisted(() => ({
  countUserLists: vi.fn(), createList: vi.fn(), updateList: vi.fn(), deleteList: vi.fn(), getList: vi.fn(), listsWithGame: vi.fn(),
  listsOfUser: vi.fn(), likedLists: vi.fn(), setLike: vi.fn(), reportList: vi.fn(), userIdByCode: vi.fn(),
}));
vi.mock("@/lib/listas/dados", () => ({ MAX_LISTS_PER_USER: 50, ...Object.fromEntries(Object.entries(d).map(([k, fn]) => [k, (...a: unknown[]) => fn(...a)])) }));
const lim = vi.hoisted(() => ({ countRecentSubmissions: vi.fn(), logSubmission: vi.fn() }));
vi.mock("@/lib/avaliacoes/dados", () => ({
  MAX_PER_HOUR: 20, REPORTS_TO_HIDE: 3,
  countRecentSubmissions: (...a: unknown[]) => lim.countRecentSubmissions(...a),
  logSubmission: (...a: unknown[]) => lim.logSubmission(...a),
}));
const moderate = vi.fn();
vi.mock("@/lib/moderacao/openai", () => ({
  ModerationUnavailable: class extends Error {},
  moderationEnabled: () => true,
  moderate: (t: string) => moderate(t),
}));

import { GET as listar, POST as criar } from "../route";
import { DELETE as apagar, GET as ver, PUT as editar } from "../[id]/route";
import { POST as curtir } from "../[id]/curtir/route";
import { POST as denunciar } from "../[id]/denunciar/route";

const USER = { id: "u1", name: "Ana", email: "ana@x.com", image: null };
const ORIGIN = "http://localhost:3000";
const req = (path: string, method = "GET", body?: unknown) =>
  new Request(`${ORIGIN}${path}`, { method, headers: { "content-type": "application/json", origin: ORIGIN }, body: body === undefined ? undefined : JSON.stringify(body) });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const g = (id: number, slug: string) => ({ id, slug, name: slug, coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: ["pc"] });
const LIST = { title: "Metroidvanias curtos", description: "", numbered: false, isPublic: true, items: [{ game: g(1, "a"), note: "" }, { game: g(2, "b"), note: "" }] };

beforeEach(() => {
  for (const f of [...Object.values(d), ...Object.values(lim), getAuth, getSessionUser, moderate, revalidatePath]) f.mockReset();
  getAuth.mockReturnValue({});
  getSessionUser.mockResolvedValue(USER);
  lim.countRecentSubmissions.mockResolvedValue(0);
  moderate.mockResolvedValue("ok");
  d.countUserLists.mockResolvedValue(0);
});

describe("criar lista", () => {
  it("sem conta: 401", async () => {
    getSessionUser.mockResolvedValue(null);
    expect((await criar(req("/api/listas", "POST", LIST))).status).toBe(401);
  });

  it("válida: modera, salva, atualiza as páginas e devolve o endereço", async () => {
    d.createList.mockResolvedValue(7);
    const res = await criar(req("/api/listas", "POST", LIST));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ id: 7, path: "/listas/7-metroidvanias-curtos" });
    expect(moderate).toHaveBeenCalledWith("Metroidvanias curtos");
    expect(revalidatePath).toHaveBeenCalledWith("/listas/[id]", "page");
  });

  it("barrada pela moderação: 422; regra: 400; 50 listas: 409", async () => {
    moderate.mockResolvedValue("flagged");
    expect((await criar(req("/api/listas", "POST", LIST))).status).toBe(422);
    expect((await criar(req("/api/listas", "POST", { ...LIST, title: "x" }))).status).toBe(400);
    d.countUserLists.mockResolvedValue(50);
    expect((await criar(req("/api/listas", "POST", LIST))).status).toBe(409);
    expect(d.createList).not.toHaveBeenCalled();
  });
});

describe("editar, ver e apagar", () => {
  it("só o dono vê para editar", async () => {
    d.getList.mockResolvedValue({ id: 3, mine: false });
    expect((await ver(req("/api/listas/3"), ctx("3"))).status).toBe(404);
    d.getList.mockResolvedValue({ id: 3, mine: true });
    expect((await ver(req("/api/listas/3"), ctx("3"))).status).toBe(200);
  });

  it("editar de outra pessoa: 404; do dono: endereço novo", async () => {
    d.updateList.mockResolvedValue(false);
    expect((await editar(req("/api/listas/3", "PUT", LIST), ctx("3"))).status).toBe(404);
    d.updateList.mockResolvedValue(true);
    const res = await editar(req("/api/listas/3", "PUT", { ...LIST, title: "Top co-op" }), ctx("3"));
    expect(await res.json()).toEqual({ id: 3, path: "/listas/3-top-co-op" });
  });

  it("apagar", async () => {
    d.deleteList.mockResolvedValue(true);
    expect((await apagar(req("/api/listas/3", "DELETE"), ctx("3"))).status).toBe(204);
    expect((await apagar(req("/api/listas/x", "DELETE"), ctx("x"))).status).toBe(404);
  });
});

describe("curtir e denunciar", () => {
  it("curtir a própria lista: 403; curtir outra: contagem", async () => {
    d.setLike.mockResolvedValueOnce("own");
    expect((await curtir(req("/api/listas/3/curtir", "POST", { on: true }), ctx("3"))).status).toBe(403);
    d.setLike.mockResolvedValueOnce({ likes: 4, liked: true });
    const res = await curtir(req("/api/listas/3/curtir", "POST", { on: true }), ctx("3"));
    expect(await res.json()).toEqual({ likes: 4, liked: true });
  });

  it("denunciar", async () => {
    d.reportList.mockResolvedValue("ok");
    expect((await denunciar(req("/api/listas/3/denunciar", "POST"), ctx("3"))).status).toBe(204);
  });
});

describe("buscar listas", () => {
  it("por jogo, por autor e as minhas", async () => {
    d.listsWithGame.mockResolvedValue([{ id: 1 }]);
    expect(await (await listar(req("/api/listas?jogo=hades"))).json()).toEqual({ lists: [{ id: 1 }] });
    d.userIdByCode.mockResolvedValue("u1");
    d.listsOfUser.mockResolvedValue([{ id: 2 }]);
    expect(await (await listar(req("/api/listas?autor=ana-u1"))).json()).toEqual({ lists: [{ id: 2 }], mine: true });
    d.likedLists.mockResolvedValue([{ id: 5 }]);
    expect(await (await listar(req("/api/listas?minhas=1"))).json()).toEqual({ mine: [{ id: 2 }], liked: [{ id: 5 }] });
    getSessionUser.mockResolvedValue(null);
    expect((await listar(req("/api/listas?minhas=1"))).status).toBe(401);
  });
});
