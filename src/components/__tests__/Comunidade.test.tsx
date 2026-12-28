import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace }), usePathname: () => "/" }));
vi.mock("@/lib/browser/authClient", () => ({ signInWith: vi.fn(), signOutAuth: vi.fn(), deleteAuthUser: vi.fn() }));

import { contaStore } from "@/lib/browser/conta";
import { gostoStore } from "@/lib/browser/gosto";
import { myPlatformsStore } from "@/lib/browser/plataformas";
import { EMPTY_GOSTO } from "@/lib/perfil/gosto";
import { HelpfulButton } from "../HelpfulButton";
import { TopicRow } from "../forum/TopicRow";
import { ForumTopic } from "../forum/ForumTopic";
import { ProfileView } from "../perfil/ProfileView";
import { ContaPanel } from "../ContaPanel";
import { AccountButton } from "../AccountButton";

const NOW = Date.now();
const res = (body: unknown, status = 200) => new Response(body === null ? null : JSON.stringify(body), { status });
const USER = { status: "user" as const, providers: ["google" as const], user: { name: "Ana Souza", email: "a@x.com", image: null, handle: "ana-s-u1" } };
let fetchMock: ReturnType<typeof vi.fn>;
const route = (h: (url: string, init?: RequestInit) => Response | Promise<Response>) => {
  fetchMock = vi.fn(async (url: string, init?: RequestInit) => h(url, init));
  vi.stubGlobal("fetch", fetchMock);
};
const bodyOf = (method: string, url: string) =>
  JSON.parse(String((fetchMock.mock.calls.find(([u, i]) => String(u).startsWith(url) && (i as RequestInit | undefined)?.method === method)![1] as RequestInit).body));

const summary = (id: number, over: Record<string, unknown> = {}) => ({
  id, title: `Tópico ${id}`, tag: "dicas" as const, spoiler: false, author: `Pessoa ${id}`, authorHandle: `pessoa-${id}`, image: null, replies: 2, solved: false,
  lastActivityAt: NOW - 3600_000, createdAt: NOW - 7200_000, mine: false, hidden: false, deleted: false, ...over,
});
const topic = (over: Record<string, unknown> = {}) => ({ ...summary(4), slug: "hades", gameName: "Hades", body: "Alguém tem dica para o chefe final?", edited: false, solutionId: null, ...over });
const reply = (id: number, over: Record<string, unknown> = {}) => ({
  id, author: `Pessoa ${id}`, authorHandle: `pessoa-${id}`, image: null, body: `Resposta ${id}`, spoiler: false, createdAt: NOW - 60_000, edited: false,
  mine: false, hidden: false, helpful: 0, votedByMe: false, solution: false, ...over,
});

beforeEach(() => {
  push.mockReset();
  replace.mockReset();
  contaStore.set(USER);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("botão Útil", () => {
  it("vota e desfaz, mostrando a contagem do servidor", async () => {
    route((_u, init) => res(JSON.parse(String(init!.body)).on ? { count: 3, voted: true } : { count: 2, voted: false }));
    render(<HelpfulButton kind="review" id={7} count={2} voted={false} canVote />);
    const btn = screen.getByRole("button", { name: /Útil/ });
    expect(btn).toHaveAttribute("aria-pressed", "false");
    expect(btn).toHaveTextContent("2");
    fireEvent.click(btn);
    await waitFor(() => expect(btn).toHaveAttribute("aria-pressed", "true"));
    expect(btn).toHaveTextContent("3");
    expect(bodyOf("POST", "/api/util")).toEqual({ tipo: "review", id: 7, on: true });
    fireEvent.click(btn);
    await waitFor(() => expect(btn).toHaveAttribute("aria-pressed", "false"));
    expect(btn).toHaveTextContent("2");
  });

  it("sem poder votar: só o número, e nada com zero", () => {
    const { rerender, container } = render(<HelpfulButton kind="reply" id={1} count={4} voted={false} canVote={false} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText(/4/)).toBeInTheDocument();
    rerender(<HelpfulButton kind="reply" id={1} count={0} voted={false} canVote={false} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("selo Resolvido", () => {
  it("aparece na lista quando o tópico tem solução", () => {
    const { rerender } = render(<ul><TopicRow slug="hades" topic={summary(1, { solved: true })} /></ul>);
    expect(screen.getByText("Resolvido")).toBeInTheDocument();
    rerender(<ul><TopicRow slug="hades" topic={summary(1)} /></ul>);
    expect(screen.queryByText("Resolvido")).toBeNull();
  });
});

describe("resposta que resolveu no tópico", () => {
  it("o autor marca uma resposta e ela vai para o destaque", async () => {
    route((url, init) => {
      if (String(url).startsWith("/api/forum/solucao")) return res(null, 204);
      void init;
      return res({ enabled: true, signedIn: true, topic: topic({ mine: true }), solution: null, replies: [reply(8), reply(9)], hasMore: false });
    });
    render(<ForumTopic slug="hades" id={4} />);
    const second = await screen.findByRole("article", { name: "Resposta de Pessoa 9" });
    fireEvent.click(within(second).getByRole("button", { name: "Marcar como solução" }));
    const highlight = await screen.findByRole("region", { name: "Resposta que resolveu" });
    expect(within(highlight).getByText("Resposta 9")).toBeInTheDocument();
    expect(bodyOf("POST", "/api/forum/solucao")).toEqual({ topico: 4, resposta: 9 });
    expect(within(second).getByText("✓ Resolveu")).toBeInTheDocument();
    fireEvent.click(within(second).getByRole("button", { name: "Desmarcar" }));
    await waitFor(() => expect(screen.queryByRole("region", { name: "Resposta que resolveu" })).toBeNull());
  });

  it("quem não é o autor só vê o destaque, sem botões", async () => {
    route(() =>
      res({ enabled: true, signedIn: true, topic: topic({ solutionId: 9 }), solution: reply(9, { solution: true }), replies: [reply(8), reply(9, { solution: true })], hasMore: false }),
    );
    render(<ForumTopic slug="hades" id={4} />);
    expect(await screen.findByRole("region", { name: "Resposta que resolveu" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Marcar como solução" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Desmarcar" })).toBeNull();
  });

  it("nomes viram links para o perfil", async () => {
    route(() => res({ enabled: true, signedIn: true, topic: topic(), solution: null, replies: [reply(8)], hasMore: false }));
    render(<ForumTopic slug="hades" id={4} />);
    expect(await screen.findByRole("link", { name: "Pessoa 8" })).toHaveAttribute("href", "/u/pessoa-8");
    expect(screen.getByRole("link", { name: "Pessoa 4" })).toHaveAttribute("href", "/u/pessoa-4");
  });
});

describe("perfil público", () => {
  const STATS = { reviews: 1, averageStars: 5, topics: 1, replies: 1, helpfulReceived: 2, solutions: 1 };
  const PROFILE = {
    handle: "pessoa-u9", name: "Bia R.", image: null, memberSince: Date.parse("2026-12-05T12:00:00Z"),
    reviews: [{ id: 1, slug: "hades", gameName: "Hades", stars: 5, body: "Jogo muito bom, recomendo para todo mundo.", createdAt: NOW, helpful: 2, coverUrl: "https://images.igdb.com/igdb/image/upload/t_cover_big/a.jpg" }],
    topics: [{ id: 4, slug: "hades", gameName: "Hades", title: "Como passar do chefe", tag: "dicas", replies: 3, solved: true, createdAt: NOW }],
    replies: [{ id: 9, topicId: 5, slug: "celeste", gameName: "Celeste", topicTitle: "Morango escondido", body: "Fica atrás da parede.", spoiler: false, createdAt: NOW, helpful: 0, solution: true }],
    stats: STATS,
    list: null,
    gameBadges: null,
    goal: null,
  };

  it("cabeçalho, números, conquistas e abas", async () => {
    route(() => res({ enabled: true, profile: PROFILE }));
    render(<ProfileView handle="pessoa-u9" />);
    expect(await screen.findByRole("heading", { level: 1, name: "Bia R." })).toBeInTheDocument();
    expect(screen.getByText("Membro desde dez. de 2026")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Compartilhar perfil" })).toBeInTheDocument();
    const stats = screen.getByRole("list", { name: "Números" });
    expect(within(stats).getByText("5,0")).toBeInTheDocument();
    expect(within(stats).getByText("Votos úteis")).toBeInTheDocument();
    const badges = screen.getByRole("list", { name: "Conquistas" });
    expect(within(badges).getByText("Solucionador").closest("li")).toHaveAttribute("data-earned", "true");
    expect(within(badges).getByText("Crítico").closest("li")).toHaveAttribute("data-earned", "false");
    expect(within(badges).getByText("Avalie 10 jogos")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Hades" })).toHaveAttribute("href", "/jogo/hades");
    fireEvent.click(screen.getByRole("tab", { name: "Tópicos (1)" }));
    expect(screen.getByRole("link", { name: /Como passar do chefe/ })).toHaveAttribute("href", "/jogo/hades/forum/4");
    fireEvent.click(screen.getByRole("tab", { name: "Respostas (1)" }));
    expect(screen.getByRole("link", { name: /Morango escondido/ })).toHaveAttribute("href", "/jogo/celeste/forum/5");
    expect(screen.getByText("Fica atrás da parede.")).toBeInTheDocument();
    expect(screen.queryByText(/zerados/)).toBeNull();
    expect(screen.queryByRole("list", { name: "Selos de jogo" })).toBeNull();
    expect(screen.queryByText(/Sua lista está escondida/)).toBeNull();
    expect(replace).not.toHaveBeenCalled();
  });

  it("selos de jogo conquistados e a meta do ano, quando a pessoa mostra", async () => {
    const gameBadges = [{ id: "arqueologo", label: "Arqueólogo", icon: "🏺", hint: "Zere um jogo lançado antes de 2000", earned: true }];
    route(() => res({ enabled: true, profile: { ...PROFILE, gameBadges, goal: { year: 2026, target: 24, done: 9 } } }));
    render(<ProfileView handle="pessoa-u9" />);
    const list = await screen.findByRole("list", { name: "Selos de jogo" });
    expect(within(list).getByText("Arqueólogo")).toBeInTheDocument();
    expect(screen.getByText("Meta de 2026: 9 de 24 zerados")).toBeInTheDocument();
  });

  it("com a lista ligada mostra contagens, gêneros e zerados", async () => {
    route(() =>
      res({ enabled: true, profile: { ...PROFILE, list: { counts: { zerei: 2, jogando: 1, desejo: 2, quero: 3 }, finished: [{ slug: "celeste", name: "Celeste", coverUrl: null }], genres: [{ name: "RPG", count: 2 }] } } }),
    );
    render(<ProfileView handle="pessoa-u9" />);
    const list = await screen.findByRole("region", { name: "Lista de jogos" });
    expect(within(list).getByText("Zerados")).toBeInTheDocument();
    // Comprados e não comprados somam no Quero jogar.
    expect(within(list).getByText("Quero jogar").nextElementSibling).toHaveTextContent("5");
    expect(within(list).queryByText("Desejos")).not.toBeInTheDocument();
    expect(within(list).queryByText("Pausados")).not.toBeInTheDocument();
    expect(within(list).getByText("RPG")).toBeInTheDocument();
    expect(within(list).getByRole("link", { name: "Celeste" })).toHaveAttribute("href", "/jogo/celeste");
    expect(within(screen.getByRole("list", { name: "Conquistas" })).getByText("Zerador")).toBeInTheDocument();
  });

  it("pausados entram nas contagens quando há algum", async () => {
    route(() => res({ enabled: true, profile: { ...PROFILE, list: { counts: { zerei: 0, jogando: 1, pausado: 2, desejo: 0, quero: 0 }, finished: [], genres: [] } } }));
    render(<ProfileView handle="pessoa-u9" />);
    const list = await screen.findByRole("region", { name: "Lista de jogos" });
    expect(within(list).getByText("Pausados").nextElementSibling).toHaveTextContent("2");
  });

  it("jogando agora: aparece no topo com links; sem jogos, não aparece", async () => {
    const list = { counts: { zerei: 0, jogando: 2, desejo: 0, quero: 0 }, finished: [], genres: [] };
    route(() =>
      res({ enabled: true, profile: { ...PROFILE, list: { ...list, playing: [{ slug: "hades", name: "Hades", coverUrl: null }, { slug: "tunic", name: "Tunic", coverUrl: "https://img/t.jpg" }] } } }),
    );
    const { unmount } = render(<ProfileView handle="pessoa-u9" />);
    const now = await screen.findByRole("region", { name: "Jogando agora" });
    expect(within(now).getByRole("link", { name: "Hades" })).toHaveAttribute("href", "/jogo/hades");
    expect(within(now).getByRole("link", { name: "Tunic" })).toHaveAttribute("href", "/jogo/tunic");
    unmount();

    route(() => res({ enabled: true, profile: { ...PROFILE, list: { ...list, playing: [] } } }));
    render(<ProfileView handle="pessoa-u9" />);
    await screen.findByRole("region", { name: "Lista de jogos" });
    expect(screen.queryByRole("region", { name: "Jogando agora" })).toBeNull();
  });

  it("Comparar listas: só no perfil de outra pessoa com a lista à mostra", async () => {
    const list = { counts: { zerei: 0, jogando: 0, desejo: 0, quero: 0 }, finished: [], playing: [], genres: [] };
    route(() => res({ enabled: true, profile: { ...PROFILE, list } }));
    const { unmount } = render(<ProfileView handle="pessoa-u9" />);
    expect(await screen.findByRole("link", { name: "Comparar listas" })).toHaveAttribute("href", `/u/${PROFILE.handle}/comparar`);
    unmount();

    route(() => res({ enabled: true, profile: PROFILE }));
    render(<ProfileView handle="pessoa-u9" />);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("link", { name: "Comparar listas" })).toBeNull();
  });

  it("no próprio perfil, a seção 'Meu gosto' (só a pessoa vê) com link para editar", async () => {
    gostoStore.set({ ...EMPTY_GOSTO, gosta: ["rpg"], evita: ["esporte"], amados: [{ id: 1, slug: "celeste", name: "Celeste", coverUrl: null }], feitoEm: 1 });
    myPlatformsStore.set(["nintendo"]);
    route(() => res({ enabled: true, profile: { ...PROFILE, handle: "ana-s-u1" } }));
    render(<ProfileView handle="ana-s-u1" />);
    const box = await screen.findByRole("region", { name: "Meu gosto" });
    expect(box).toHaveTextContent("Só você vê");
    expect(box).toHaveTextContent("Nintendo");
    expect(box).toHaveTextContent("RPG");
    expect(box).toHaveTextContent("Esporte");
    expect(within(box).getByRole("link", { name: "Celeste" })).toHaveAttribute("href", "/jogo/celeste");
    expect(within(box).getByRole("link", { name: "Editar meu gosto" })).toHaveAttribute("href", "/comecar?voltar=%2Fu%2Fana-s-u1");
    gostoStore.set(EMPTY_GOSTO);
    myPlatformsStore.set([]);
  });

  it("no próprio perfil sem gosto: convite; no perfil dos outros, nada", async () => {
    gostoStore.set(EMPTY_GOSTO);
    route(() => res({ enabled: true, profile: { ...PROFILE, handle: "ana-s-u1" } }));
    const { unmount } = render(<ProfileView handle="ana-s-u1" />);
    const box = await screen.findByRole("region", { name: "Meu gosto" });
    expect(within(box).getByRole("link", { name: "Configurar meu gosto" })).toBeInTheDocument();
    unmount();
    route(() => res({ enabled: true, profile: PROFILE }));
    render(<ProfileView handle="pessoa-u9" />);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("region", { name: "Meu gosto" })).toBeNull();
  });

  it("no próprio perfil, avisa que a lista está escondida", async () => {
    route(() => res({ enabled: true, profile: { ...PROFILE, handle: "ana-s-u1" } }));
    render(<ProfileView handle="ana-s-u1" />);
    expect(await screen.findByText(/Sua lista está escondida/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Mostrar minha lista" })).toHaveAttribute("href", "/conta");
  });

  it("sem posts: convite; nome desatualizado redireciona; inexistente: não encontrado", async () => {
    route(() => res({ enabled: true, profile: { ...PROFILE, reviews: [], topics: [], replies: [], stats: { ...STATS, reviews: 0, topics: 0, replies: 0, averageStars: null } } }));
    const { unmount } = render(<ProfileView handle="nome-velho-u9" />);
    expect(await screen.findByText("Ainda não participou da comunidade.")).toBeInTheDocument();
    expect(replace).toHaveBeenCalledWith("/u/pessoa-u9");
    unmount();
    route(() => res({ error: "não encontrado" }, 404));
    render(<ProfileView handle="x-zzzz" />);
    expect(await screen.findByText("Perfil não encontrado")).toBeInTheDocument();
  });
});

describe("perfil na conta", () => {
  it("/conta liga a lista no perfil e tem o link Meu perfil", async () => {
    route((_u, init) => res(init?.method === "PUT" ? { showList: true, handle: "ana-s-u1" } : { showList: false, handle: "ana-s-u1" }));
    render(<ContaPanel />);
    const box = await screen.findByRole("checkbox", { name: "Mostrar minha lista no perfil público" });
    await waitFor(() => expect(box).not.toBeDisabled());
    expect(box).not.toBeChecked();
    fireEvent.click(box);
    await waitFor(() => expect(box).toBeChecked());
    expect(bodyOf("PUT", "/api/perfil/config")).toEqual({ showList: true });
    expect(screen.getByRole("link", { name: "Meu perfil" })).toHaveAttribute("href", "/u/ana-s-u1");
  });

  it("menu da conta tem Meu perfil", () => {
    render(<AccountButton />);
    fireEvent.click(screen.getByRole("button", { name: /Ana Souza|conta/i }));
    expect(screen.getByRole("menuitem", { name: "Meu perfil" })).toHaveAttribute("href", "/u/ana-s-u1");
  });
});
