import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/" }));
const signInWith = vi.fn<(p: string) => Promise<void>>(async () => {});
vi.mock("@/lib/browser/authClient", () => ({ signInWith: (p: string) => signInWith(p), signOutAuth: vi.fn(), deleteAuthUser: vi.fn() }));

import { contaStore } from "@/lib/browser/conta";
import { ForumPreview } from "../forum/ForumPreview";
import { ForumTopic } from "../forum/ForumTopic";
import { ForumTopics } from "../forum/ForumTopics";

const NOW = Date.now();
const summary = (id: number, over: Record<string, unknown> = {}) => ({
  id, title: `Tópico ${id}`, tag: "dicas", spoiler: false, author: `Pessoa ${id}`, image: null, replies: 2, lastActivityAt: NOW - 2 * 3600_000, createdAt: NOW - 3 * 3600_000, mine: false, hidden: false, deleted: false, ...over,
});
const topic = (over: Record<string, unknown> = {}) => ({ ...summary(4), slug: "hades", gameName: "Hades", body: "Alguém tem dica para o chefe final?", edited: false, ...over });
const reply = (id: number, over: Record<string, unknown> = {}) => ({ id, author: `Pessoa ${id}`, image: null, body: `Resposta ${id}`, spoiler: false, createdAt: NOW - 60_000, edited: false, mine: false, hidden: false, ...over });
const res = (body: unknown, status = 200) => new Response(body === null ? null : JSON.stringify(body), { status });
const USER = { status: "user" as const, providers: ["google" as const], user: { name: "Ana", email: "a@x.com", image: null } };

let fetchMock: ReturnType<typeof vi.fn>;
const route = (h: (url: string, init?: RequestInit) => Response | Promise<Response>) => {
  fetchMock = vi.fn(async (url: string, init?: RequestInit) => h(url, init));
  vi.stubGlobal("fetch", fetchMock);
};
const calls = (method: string) => fetchMock.mock.calls.filter(([, i]) => (i as RequestInit | undefined)?.method === method);

beforeEach(() => {
  push.mockReset();
  contaStore.set(USER);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("bloco Fórum na página do jogo", () => {
  it("3 tópicos recentes e link para todos", async () => {
    route(() => res({ enabled: true, signedIn: true, topics: [summary(1), summary(2), summary(3)], hasMore: true }));
    render(<ForumPreview slug="hades" />);
    expect(await screen.findByRole("link", { name: /Tópico 1/ })).toHaveAttribute("href", "/jogo/hades/forum/1");
    expect(screen.getByRole("link", { name: "Ver todos os tópicos" })).toHaveAttribute("href", "/jogo/hades/forum");
    expect(fetchMock).toHaveBeenCalledWith("/api/forum?jogo=hades&limite=3", expect.anything());
  });
  it("vazio convida a criar", async () => {
    route(() => res({ enabled: true, signedIn: true, topics: [], hasMore: false }));
    render(<ForumPreview slug="hades" />);
    expect(await screen.findByText("Ninguém abriu um tópico ainda.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Criar o primeiro tópico" })).toHaveAttribute("href", "/jogo/hades/forum");
  });
  it("conta desligada: nada", async () => {
    contaStore.set({ status: "off" });
    route(() => res({ enabled: false, signedIn: false, topics: [], hasMore: false }));
    const { container } = render(<ForumPreview slug="hades" />);
    await new Promise((r) => setTimeout(r, 10));
    expect(container).toBeEmptyDOMElement();
  });
});

describe("lista de tópicos", () => {
  it("linhas, filtro por etiqueta e ver mais", async () => {
    route((url) => {
      if (url.includes("etiqueta=bugs")) return res({ enabled: true, signedIn: true, topics: [summary(7, { tag: "bugs", title: "Trava no capítulo 3" })], hasMore: false });
      if (url.includes("desde=3")) return res({ enabled: true, signedIn: true, topics: [summary(30)], hasMore: false });
      return res({ enabled: true, signedIn: true, topics: [summary(1, { spoiler: true }), summary(2, { deleted: true, title: "", author: null, replies: 3 }), summary(3, { mine: true, hidden: true })], hasMore: true });
    });
    render(<ForumTopics slug="hades" gameName="Hades" />);
    const row = (await screen.findByRole("link", { name: /Tópico 1/ })).closest("li")!;
    expect(within(row).getByText("Dicas")).toBeInTheDocument();
    expect(within(row).getByText("Spoiler")).toBeInTheDocument();
    expect(within(row).getByText("2 respostas")).toBeInTheDocument();
    expect(within(row).getByText("há 2 horas")).toBeInTheDocument();
    expect(screen.getByText("[tópico apagado pelo autor]")).toBeInTheDocument();
    expect(screen.getByText("Em revisão")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ver mais tópicos" }));
    expect(await screen.findByText("Tópico 30")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Bugs" }));
    expect(await screen.findByText("Trava no capítulo 3")).toBeInTheDocument();
    expect(screen.queryByText("Tópico 1")).not.toBeInTheDocument();
  });

  it("novo tópico publica e abre o tópico", async () => {
    route((url, init) => (init?.method === "POST" ? res({ topic: topic({ id: 42 }) }, 201) : res({ enabled: true, signedIn: true, topics: [], hasMore: false })));
    render(<ForumTopics slug="hades" gameName="Hades" />);
    fireEvent.click(await screen.findByRole("button", { name: "Novo tópico" }));
    expect(screen.getByText("Não coloque spoiler no título.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Etiqueta"), { target: { value: "platina" } });
    fireEvent.change(screen.getByLabelText("Título"), { target: { value: "Platina vale a pena?" } });
    fireEvent.change(screen.getByLabelText("Texto"), { target: { value: "Quanto tempo leva para platinar esse jogo?" } });
    fireEvent.click(screen.getByLabelText("Contém spoiler"));
    fireEvent.click(screen.getByRole("button", { name: "Publicar tópico" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/jogo/hades/forum/42"));
    expect(JSON.parse(calls("POST")[0][1].body as string)).toEqual({ jogo: "hades", gameName: "Hades", tag: "platina", title: "Platina vale a pena?", body: "Quanto tempo leva para platinar esse jogo?", spoiler: true });
  });

  it("recusa mantém o formulário", async () => {
    route((url, init) =>
      init?.method === "POST" ? res({ error: "regra", message: "Não use links, e-mails ou telefones." }, 400) : res({ enabled: true, signedIn: true, topics: [], hasMore: false }),
    );
    render(<ForumTopics slug="hades" gameName="Hades" />);
    fireEvent.click(await screen.findByRole("button", { name: "Novo tópico" }));
    fireEvent.change(screen.getByLabelText("Título"), { target: { value: "Guia completo aqui" } });
    fireEvent.change(screen.getByLabelText("Texto"), { target: { value: "Veja em www.site.com tudo sobre." } });
    fireEvent.click(screen.getByRole("button", { name: "Publicar tópico" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não use links, e-mails ou telefones.");
    expect(screen.getByLabelText("Texto")).toHaveValue("Veja em www.site.com tudo sobre.");
  });

  it("sem conta: convite; sem moderação: só leitura", async () => {
    contaStore.set({ status: "anon", providers: ["google"] });
    route(() => res({ enabled: true, signedIn: false, topics: [], hasMore: false }));
    const { unmount } = render(<ForumTopics slug="hades" gameName="Hades" />);
    expect(await screen.findByText("Entre para participar.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Entrar com Google" }));
    expect(signInWith).toHaveBeenCalledWith("google");
    unmount();
    contaStore.set(USER);
    route(() => res({ enabled: false, signedIn: true, topics: [], hasMore: false }));
    render(<ForumTopics slug="hades" gameName="Hades" />);
    expect(await screen.findByText("Ninguém abriu um tópico ainda.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Novo tópico" })).not.toBeInTheDocument();
  });
});

describe("tópico", () => {
  const page = (over: Record<string, unknown> = {}) => ({ enabled: true, signedIn: true, topic: topic(), replies: [reply(1), reply(2, { spoiler: true, body: "O chefe é o pai dele" })], hasMore: false, ...over });

  it("mostra o tópico, respostas e esconde spoiler até clicar", async () => {
    route(() => res(page()));
    render(<ForumTopic slug="hades" id={4} />);
    expect(await screen.findByRole("heading", { level: 1, name: "Tópico 4" })).toBeInTheDocument();
    expect(screen.getByText("Alguém tem dica para o chefe final?")).toBeInTheDocument();
    expect(screen.getByText("Resposta 1")).toBeInTheDocument();
    const hiddenText = screen.getByText("O chefe é o pai dele");
    expect(hiddenText.closest("[aria-hidden='true']")).not.toBeNull();
    expect(screen.getByText("Spoiler escondido")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mostrar spoiler" }));
    expect(screen.getByText("O chefe é o pai dele").closest("[aria-hidden='true']")).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith("/api/forum/topico?id=4", expect.anything());
  });

  it("responder adiciona no fim; denunciar", async () => {
    route((url, init) => {
      if (init?.method === "POST" && url === "/api/forum/respostas") return res({ reply: reply(99, { body: "Valeu, funcionou!", mine: true }) }, 201);
      if (init?.method === "POST") return res(null, 204);
      return res(page());
    });
    render(<ForumTopic slug="hades" id={4} />);
    fireEvent.change(await screen.findByLabelText("Sua resposta"), { target: { value: "Valeu, funcionou!" } });
    fireEvent.click(screen.getByRole("button", { name: "Responder" }));
    expect(await screen.findByText("Valeu, funcionou!")).toBeInTheDocument();
    expect(screen.getByLabelText("Sua resposta")).toHaveValue("");
    expect(JSON.parse(calls("POST")[0][1].body as string)).toEqual({ topicId: 4, body: "Valeu, funcionou!", spoiler: false });
    const first = screen.getByRole("article", { name: "Resposta de Pessoa 1" });
    fireEvent.click(within(first).getByRole("button", { name: "Denunciar" }));
    expect(await within(first).findByText("Denunciado")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/forum/denunciar", expect.objectContaining({ body: JSON.stringify({ kind: "reply", id: 1 }) }));
  });

  it("o seu tópico: editar e apagar volta para a lista", async () => {
    route((url, init) => {
      if (init?.method === "PATCH") return res({ topic: topic({ mine: true, title: "Título editado aqui", edited: true }) });
      if (init?.method === "DELETE") return res(null, 204);
      return res(page({ topic: topic({ mine: true }) }));
    });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<ForumTopic slug="hades" id={4} />);
    const main = await screen.findByRole("article", { name: "Tópico" });
    fireEvent.click(within(main).getByRole("button", { name: "Editar" }));
    fireEvent.change(screen.getByLabelText("Título"), { target: { value: "Título editado aqui" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Título editado aqui" })).toBeInTheDocument();
    expect(screen.getByText("(editado)")).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("article", { name: "Tópico" })).getByRole("button", { name: "Apagar" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/jogo/hades/forum"));
  });

  it("apagado, em revisão e inexistente", async () => {
    route(() => res(page({ topic: topic({ deleted: true, title: "", body: "", author: null }) })));
    const a = render(<ForumTopic slug="hades" id={4} />);
    expect(await screen.findByRole("heading", { level: 1, name: "[tópico apagado pelo autor]" })).toBeInTheDocument();
    expect(screen.getByText("Este tópico não aceita respostas.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Sua resposta")).not.toBeInTheDocument();
    a.unmount();
    route(() => res(page({ topic: topic({ hidden: true, title: "", body: "" }), replies: [] })));
    const b = render(<ForumTopic slug="hades" id={4} />);
    expect(await screen.findByText("Este tópico está em revisão.")).toBeInTheDocument();
    b.unmount();
    route(() => res({ error: "x" }, 404));
    render(<ForumTopic slug="hades" id={4} />);
    expect(await screen.findByText("Tópico não encontrado.")).toBeInTheDocument();
  });
});
