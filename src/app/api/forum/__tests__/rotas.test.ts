import { beforeEach, describe, expect, it, vi } from "vitest";

const getAuth = vi.fn();
const getSessionUser = vi.fn();
vi.mock("@/lib/conta/auth", () => ({ getAuth: () => getAuth(), getSessionUser: (r: Request) => getSessionUser(r) }));
vi.mock("@/lib/conta/db", () => ({ getPool: () => ({ query: vi.fn() }) }));
const f = vi.hoisted(() => ({
  listTopics: vi.fn(), getTopic: vi.fn(), listReplies: vi.fn(), createTopic: vi.fn(), updateTopic: vi.fn(), deleteTopic: vi.fn(),
  createReply: vi.fn(), updateReply: vi.fn(), deleteReply: vi.fn(), report: vi.fn(), getReply: vi.fn(),
}));
vi.mock("@/lib/forum/dados", () => ({
  TOPICS_PAGE: 20,
  ...Object.fromEntries(Object.entries(f).map(([k, fn]) => [k, (...a: unknown[]) => fn(...a)])),
}));
const lim = vi.hoisted(() => ({ countRecentSubmissions: vi.fn(), logSubmission: vi.fn() }));
vi.mock("@/lib/avaliacoes/dados", () => ({
  MAX_PER_HOUR: 20,
  countRecentSubmissions: (...a: unknown[]) => lim.countRecentSubmissions(...a),
  logSubmission: (...a: unknown[]) => lim.logSubmission(...a),
}));
const moderate = vi.fn();
vi.mock("@/lib/moderacao/openai", () => ({
  ModerationUnavailable: class extends Error {},
  moderationEnabled: () => Boolean(process.env.OPENAI_API_KEY),
  moderate: (t: string) => moderate(t),
}));

import { GET as listar, POST as criar } from "../route";
import { DELETE as apagarTopico, GET as verTopico, PATCH as editarTopico } from "../topico/route";
import { DELETE as apagarResposta, PATCH as editarResposta, POST as responder } from "../respostas/route";
import { POST as denunciar } from "../denunciar/route";

const USER = { id: "u1", name: "Ana", email: "ana@x.com", image: null };
const ORIGIN = "http://localhost:3000";
const req = (path: string, method = "GET", body?: unknown) =>
  new Request(`${ORIGIN}${path}`, { method, headers: { "content-type": "application/json", origin: ORIGIN }, body: body === undefined ? undefined : JSON.stringify(body) });
const TOPIC = { id: 4, title: "Como passar do chefe", body: "Alguém tem dica para o chefe final?", tag: "dicas", mine: true };
const REPLY = { id: 9, body: "Use o escudo no segundo ataque.", mine: true };
const NEW_TOPIC = { jogo: "hades", gameName: "Hades", tag: "dicas", title: "Como passar do chefe", body: "Alguém tem dica para o chefe final?", spoiler: false };

beforeEach(() => {
  getAuth.mockReset().mockReturnValue({});
  getSessionUser.mockReset().mockResolvedValue(USER);
  for (const fn of [...Object.values(f), ...Object.values(lim)]) fn.mockReset();
  f.listTopics.mockResolvedValue({ topics: [TOPIC], hasMore: false });
  f.getTopic.mockResolvedValue(TOPIC);
  f.listReplies.mockResolvedValue({ replies: [REPLY], hasMore: false });
  f.createTopic.mockResolvedValue(TOPIC);
  f.updateTopic.mockResolvedValue(TOPIC);
  f.deleteTopic.mockResolvedValue(true);
  f.createReply.mockResolvedValue(REPLY);
  f.updateReply.mockResolvedValue(REPLY);
  f.deleteReply.mockResolvedValue(true);
  f.report.mockResolvedValue("ok");
  lim.countRecentSubmissions.mockResolvedValue(0);
  moderate.mockReset().mockResolvedValue("ok");
  vi.stubEnv("OPENAI_API_KEY", "sk-test");
});

describe("lista de tópicos", () => {
  it("pública, com filtro e paginação", async () => {
    getSessionUser.mockResolvedValue(null);
    const res = await listar(req("/api/forum?jogo=hades&etiqueta=bugs&desde=20&limite=3"));
    expect(await res.json()).toEqual({ enabled: true, signedIn: false, topics: [TOPIC], hasMore: false });
    expect(f.listTopics).toHaveBeenCalledWith(expect.anything(), "hades", null, { tag: "bugs", offset: 20, limit: 3 });
  });
  it("etiqueta desconhecida é ignorada; limite máximo 20; slug inválido 400; conta desligada vazia", async () => {
    await listar(req("/api/forum?jogo=hades&etiqueta=x&limite=500"));
    expect(f.listTopics).toHaveBeenCalledWith(expect.anything(), "hades", "u1", { tag: undefined, offset: 0, limit: 20 });
    expect((await listar(req("/api/forum?jogo=Nope"))).status).toBe(400);
    getAuth.mockReturnValue(null);
    expect(await (await listar(req("/api/forum?jogo=hades"))).json()).toEqual({ enabled: false, signedIn: false, topics: [], hasMore: false });
  });
});

describe("criar tópico", () => {
  it("verifica título e texto juntos e cria", async () => {
    const res = await criar(req("/api/forum", "POST", NEW_TOPIC));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ topic: TOPIC });
    expect(moderate).toHaveBeenCalledWith("Como passar do chefe\n\nAlguém tem dica para o chefe final?");
    expect(f.createTopic).toHaveBeenCalledWith(expect.anything(), "u1", { slug: "hades", gameName: "Hades", tag: "dicas", title: "Como passar do chefe", body: "Alguém tem dica para o chefe final?", spoiler: false });
    expect(lim.logSubmission).toHaveBeenCalled();
  });
  it("recusas", async () => {
    expect((await criar(req("/api/forum", "POST", { ...NEW_TOPIC, tag: "x" }))).status).toBe(400);
    let res = await criar(req("/api/forum", "POST", { ...NEW_TOPIC, title: "Oi" }));
    expect(res.status).toBe(400);
    expect((await res.json()).message).toBe("Escreva pelo menos 10 caracteres.");
    res = await criar(req("/api/forum", "POST", { ...NEW_TOPIC, title: "Chefe difícil\ndemais" }));
    expect((await res.json()).message).toBe("Use uma linha só no título.");
    expect(moderate).not.toHaveBeenCalled();
    moderate.mockResolvedValueOnce("flagged");
    res = await criar(req("/api/forum", "POST", NEW_TOPIC));
    expect(res.status).toBe(422);
    expect((await res.json()).message).toBe("Seu post foi barrado por conter conteúdo ofensivo ou perigoso. Reescreva sem isso.");
    lim.countRecentSubmissions.mockResolvedValueOnce(20);
    res = await criar(req("/api/forum", "POST", NEW_TOPIC));
    expect(res.status).toBe(429);
    vi.stubEnv("OPENAI_API_KEY", "");
    expect((await criar(req("/api/forum", "POST", NEW_TOPIC))).status).toBe(503);
    getSessionUser.mockResolvedValue(null);
    expect((await criar(req("/api/forum", "POST", NEW_TOPIC))).status).toBe(401);
    expect(f.createTopic).not.toHaveBeenCalled();
  });
});

describe("tópico", () => {
  it("mostra tópico e respostas", async () => {
    const body = await (await verTopico(req("/api/forum/topico?id=4&desde=50"))).json();
    expect(body).toEqual({ enabled: true, signedIn: true, topic: TOPIC, solution: null, replies: [REPLY], hasMore: false });
    expect(f.listReplies).toHaveBeenCalledWith(expect.anything(), 4, "u1", 50);
  });
  it("traz a resposta que resolveu à parte", async () => {
    f.getTopic.mockResolvedValueOnce({ ...TOPIC, solutionId: 9 });
    f.getReply.mockResolvedValueOnce({ ...REPLY, solution: true });
    const body = await (await verTopico(req("/api/forum/topico?id=4"))).json();
    expect(body.solution).toEqual({ ...REPLY, solution: true });
    expect(f.getReply).toHaveBeenCalledWith(expect.anything(), 9, "u1");
  });
  it("não existe 404; escondido de outra pessoa vem sem respostas", async () => {
    f.getTopic.mockResolvedValueOnce(null);
    expect((await verTopico(req("/api/forum/topico?id=4"))).status).toBe(404);
    expect((await verTopico(req("/api/forum/topico?id=x"))).status).toBe(400);
    f.getTopic.mockResolvedValueOnce({ ...TOPIC, mine: false, hidden: true, title: "", body: "" });
    const body = await (await verTopico(req("/api/forum/topico?id=4"))).json();
    expect(body.replies).toEqual([]);
    expect(f.listReplies).not.toHaveBeenCalled();
  });
  it("editar passa pela moderação de novo", async () => {
    moderate.mockResolvedValueOnce("flagged");
    const res = await editarTopico(req("/api/forum/topico", "PATCH", { id: 4, tag: "geral", title: "Título novo aqui", body: "Texto ofensivo trocado depois.", spoiler: true }));
    expect(res.status).toBe(422);
    expect(f.updateTopic).not.toHaveBeenCalled();
    const ok = await editarTopico(req("/api/forum/topico", "PATCH", { id: 4, tag: "geral", title: "Título novo aqui", body: "Texto normal agora, tudo certo.", spoiler: true }));
    expect(ok.status).toBe(200);
    expect(f.updateTopic).toHaveBeenCalledWith(expect.anything(), "u1", 4, expect.objectContaining({ tag: "geral", title: "Título novo aqui", spoiler: true }));
    f.updateTopic.mockResolvedValueOnce(null);
    expect((await editarTopico(req("/api/forum/topico", "PATCH", { id: 4, tag: "geral", title: "Título novo aqui", body: "Texto normal agora, tudo certo.", spoiler: false }))).status).toBe(404);
  });
  it("apagar", async () => {
    expect((await apagarTopico(req("/api/forum/topico?id=4", "DELETE"))).status).toBe(204);
    f.deleteTopic.mockResolvedValueOnce(false);
    expect((await apagarTopico(req("/api/forum/topico?id=4", "DELETE"))).status).toBe(404);
  });
});

describe("respostas", () => {
  it("responder: curto vale, fechado 409, sumido 404", async () => {
    const res = await responder(req("/api/forum/respostas", "POST", { topicId: 4, body: "Valeu, funcionou!", spoiler: false }));
    expect(res.status).toBe(201);
    expect(moderate).toHaveBeenCalledWith("Valeu, funcionou!");
    f.createReply.mockResolvedValueOnce("closed");
    let r = await responder(req("/api/forum/respostas", "POST", { topicId: 4, body: "Valeu, funcionou!", spoiler: false }));
    expect(r.status).toBe(409);
    expect((await r.json()).message).toBe("Este tópico não aceita respostas.");
    f.createReply.mockResolvedValueOnce("missing");
    r = await responder(req("/api/forum/respostas", "POST", { topicId: 4, body: "Valeu, funcionou!", spoiler: false }));
    expect(r.status).toBe(404);
    r = await responder(req("/api/forum/respostas", "POST", { topicId: 4, body: "Valeu!!", spoiler: false }));
    expect(r.status).toBe(400);
  });
  it("editar e apagar", async () => {
    expect((await editarResposta(req("/api/forum/respostas", "PATCH", { id: 9, body: "Corrigindo: use o escudo.", spoiler: true }))).status).toBe(200);
    expect(f.updateReply).toHaveBeenCalledWith(expect.anything(), "u1", 9, { body: "Corrigindo: use o escudo.", spoiler: true });
    expect((await apagarResposta(req("/api/forum/respostas?id=9", "DELETE"))).status).toBe(204);
    f.deleteReply.mockResolvedValueOnce(false);
    expect((await apagarResposta(req("/api/forum/respostas?id=9", "DELETE"))).status).toBe(404);
  });
});

describe("denunciar", () => {
  it("tópico ou resposta", async () => {
    expect((await denunciar(req("/api/forum/denunciar", "POST", { kind: "reply", id: 9 }))).status).toBe(204);
    expect(f.report).toHaveBeenCalledWith(expect.anything(), "u1", "reply", 9);
    expect((await denunciar(req("/api/forum/denunciar", "POST", { kind: "x", id: 9 }))).status).toBe(400);
    f.report.mockResolvedValueOnce("own");
    expect((await denunciar(req("/api/forum/denunciar", "POST", { kind: "topic", id: 4 }))).status).toBe(400);
    f.report.mockResolvedValueOnce("missing");
    expect((await denunciar(req("/api/forum/denunciar", "POST", { kind: "topic", id: 4 }))).status).toBe(404);
  });
});
