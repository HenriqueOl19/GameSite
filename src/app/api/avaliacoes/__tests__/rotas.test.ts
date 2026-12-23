import { beforeEach, describe, expect, it, vi } from "vitest";

const getAuth = vi.fn();
const getSessionUser = vi.fn();
vi.mock("@/lib/conta/auth", () => ({ getAuth: () => getAuth(), getSessionUser: (r: Request) => getSessionUser(r) }));
vi.mock("@/lib/conta/db", () => ({ getPool: () => ({ query: vi.fn() }) }));
const d = vi.hoisted(() => ({
  listReviews: vi.fn(),
  getMyReview: vi.fn(),
  hasFinished: vi.fn(),
  upsertReview: vi.fn(),
  deleteReview: vi.fn(),
  reportReview: vi.fn(),
  countRecentSubmissions: vi.fn(),
  logSubmission: vi.fn(),
}));
vi.mock("@/lib/avaliacoes/dados", () => ({
  MAX_PER_HOUR: 10,
  ...Object.fromEntries(Object.entries(d).map(([k, f]) => [k, (...a: unknown[]) => f(...a)])),
}));
const moderate = vi.fn();
vi.mock("@/lib/moderacao/openai", () => ({
  ModerationUnavailable: class extends Error {},
  moderationEnabled: () => Boolean(process.env.OPENAI_API_KEY),
  moderate: (t: string) => moderate(t),
}));

import { ModerationUnavailable } from "@/lib/moderacao/openai";
import { DELETE, GET, PUT } from "../route";
import { POST as denunciar } from "../denunciar/route";

const USER = { id: "u1", name: "Ana", email: "ana@x.com", image: null };
const ORIGIN = "http://localhost:3000";
const req = (path: string, method = "GET", body?: unknown) =>
  new Request(`${ORIGIN}${path}`, {
    method,
    headers: { "content-type": "application/json", origin: ORIGIN },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const BODY = "Jogo muito bom, recomendo para todo mundo.";
const REVIEW = { id: 7, author: "Ana", image: null, stars: 5, body: BODY, createdAt: 1, mine: true, hidden: false };
const PAGE = { average: 5, count: 1, reviews: [REVIEW], next: null };
const put = (over: Record<string, unknown> = {}) => PUT(req("/api/avaliacoes", "PUT", { jogo: "hades", gameName: "Hades", stars: 5, body: BODY, ...over }));

beforeEach(() => {
  getAuth.mockReset().mockReturnValue({});
  getSessionUser.mockReset().mockResolvedValue(USER);
  for (const f of Object.values(d)) f.mockReset();
  d.listReviews.mockResolvedValue(PAGE);
  d.getMyReview.mockResolvedValue(null);
  d.hasFinished.mockResolvedValue(true);
  d.upsertReview.mockResolvedValue(REVIEW);
  d.countRecentSubmissions.mockResolvedValue(0);
  d.reportReview.mockResolvedValue("ok");
  moderate.mockReset().mockResolvedValue("ok");
  vi.stubEnv("OPENAI_API_KEY", "sk-test");
});

describe("GET /api/avaliacoes", () => {
  it("público: lista sem sessão", async () => {
    getSessionUser.mockResolvedValue(null);
    const res = await GET(req("/api/avaliacoes?jogo=hades"));
    expect(await res.json()).toEqual({ enabled: true, ...PAGE, me: null });
    expect(d.listReviews).toHaveBeenCalledWith(expect.anything(), "hades", null, undefined);
  });

  it("conectado: diz se pode avaliar e traz a sua", async () => {
    d.getMyReview.mockResolvedValue(REVIEW);
    const body = await (await GET(req("/api/avaliacoes?jogo=hades&antes=20"))).json();
    expect(body.me).toEqual({ canReview: true, review: REVIEW });
    expect(d.listReviews).toHaveBeenCalledWith(expect.anything(), "hades", "u1", 20);
    d.hasFinished.mockResolvedValue(false);
    expect((await (await GET(req("/api/avaliacoes?jogo=hades"))).json()).me).toEqual({ canReview: false, reason: "zerei", review: REVIEW });
  });

  it("slug inválido 400; conta desligada vem vazia", async () => {
    expect((await GET(req("/api/avaliacoes?jogo=Bad Slug"))).status).toBe(400);
    getAuth.mockReturnValue(null);
    expect(await (await GET(req("/api/avaliacoes?jogo=hades"))).json()).toEqual({ enabled: false, average: null, count: 0, reviews: [], next: null, me: null });
  });

  it("sem chave da OpenAI: lista, mas enabled false", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    expect((await (await GET(req("/api/avaliacoes?jogo=hades"))).json()).enabled).toBe(false);
  });
});

describe("PUT /api/avaliacoes", () => {
  it("publica depois das regras e da moderação", async () => {
    const res = await put({ gameName: "H".repeat(300) });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ review: REVIEW });
    expect(moderate).toHaveBeenCalledWith(BODY);
    expect(d.logSubmission).toHaveBeenCalled();
    expect(d.upsertReview).toHaveBeenCalledWith(expect.anything(), "u1", { slug: "hades", gameName: "H".repeat(200), stars: 5, body: BODY });
  });

  it("dados inválidos 400", async () => {
    for (const over of [{ stars: 0 }, { stars: 6 }, { stars: 4.5 }, { body: 3 }, { jogo: "X" }, { gameName: "" }]) {
      const res = await put(over);
      expect(res.status).toBe(400);
    }
    expect(d.upsertReview).not.toHaveBeenCalled();
  });

  it("não zerou 403", async () => {
    d.hasFinished.mockResolvedValue(false);
    const res = await put();
    expect(res.status).toBe(403);
    expect((await res.json()).message).toBe("Marque o jogo como Zerei na sua lista para avaliar.");
  });

  it("limite por hora 429", async () => {
    d.countRecentSubmissions.mockResolvedValue(10);
    const res = await put();
    expect(res.status).toBe(429);
    expect((await res.json()).message).toBe("Muitos envios. Tente daqui a pouco.");
    expect(d.logSubmission).not.toHaveBeenCalled();
  });

  it("regra recusa sem chamar a OpenAI", async () => {
    const res = await put({ body: "kkkkkk muito bom demais mesmo" });
    expect(res.status).toBe(400);
    expect((await res.json()).message).toBe("Evite repetir o mesmo caractere tantas vezes.");
    expect(moderate).not.toHaveBeenCalled();
  });

  it("barrada pela moderação 422; fora do ar 503", async () => {
    moderate.mockResolvedValueOnce("flagged");
    let res = await put();
    expect(res.status).toBe(422);
    expect((await res.json()).message).toBe("Sua avaliação foi barrada por conter conteúdo ofensivo ou perigoso. Reescreva sem isso.");
    moderate.mockRejectedValueOnce(new ModerationUnavailable("x"));
    res = await put();
    expect(res.status).toBe(503);
    expect((await res.json()).message).toBe("Não deu para verificar agora. Tente em alguns minutos.");
    vi.stubEnv("OPENAI_API_KEY", "");
    expect((await put()).status).toBe(503);
    expect(d.upsertReview).not.toHaveBeenCalled();
  });

  it("sem sessão 401; outro site 403", async () => {
    getSessionUser.mockResolvedValue(null);
    expect((await put()).status).toBe(401);
    getSessionUser.mockResolvedValue(USER);
    const evil = new Request(`${ORIGIN}/api/avaliacoes`, { method: "PUT", headers: { origin: "https://evil.com" }, body: "{}" });
    expect((await PUT(evil)).status).toBe(403);
  });
});

describe("apagar e denunciar", () => {
  it("DELETE apaga a sua", async () => {
    expect((await DELETE(req("/api/avaliacoes?jogo=hades", "DELETE"))).status).toBe(204);
    expect(d.deleteReview).toHaveBeenCalledWith(expect.anything(), "u1", "hades");
    expect((await DELETE(req("/api/avaliacoes?jogo=", "DELETE"))).status).toBe(400);
  });

  it("denunciar", async () => {
    expect((await denunciar(req("/api/avaliacoes/denunciar", "POST", { id: 7 }))).status).toBe(204);
    expect(d.reportReview).toHaveBeenCalledWith(expect.anything(), "u1", 7);
    d.reportReview.mockResolvedValueOnce("own");
    expect((await denunciar(req("/api/avaliacoes/denunciar", "POST", { id: 7 }))).status).toBe(400);
    d.reportReview.mockResolvedValueOnce("missing");
    expect((await denunciar(req("/api/avaliacoes/denunciar", "POST", { id: 7 }))).status).toBe(404);
    expect((await denunciar(req("/api/avaliacoes/denunciar", "POST", { id: "x" }))).status).toBe(400);
  });
});
