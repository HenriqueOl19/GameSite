import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const signInWith = vi.fn<(p: string) => Promise<void>>(async () => {});
vi.mock("@/lib/browser/authClient", () => ({ signInWith: (p: string) => signInWith(p), signOutAuth: vi.fn(), deleteAuthUser: vi.fn() }));

import { contaStore } from "@/lib/browser/conta";
import { removeFromList, saveToList } from "@/lib/browser/lista";
import { CommunityPill } from "../CommunityPill";
import { GameReviews } from "../GameReviews";

const GAME = { id: 1, slug: "hades", name: "Hades", coverUrl: null, year: 2020, rating: 90, genres: [], platformFamilies: [] };
const BODY = "Jogo muito bom, recomendo para todo mundo.";
const rev = (id: number, over: Record<string, unknown> = {}) => ({ id, author: `Pessoa ${id}`, image: null, stars: 4, body: `Texto ${id}`, createdAt: Date.UTC(2026, 11, 20, 15), mine: false, hidden: false, ...over });
const page = (over: Record<string, unknown> = {}) => ({ enabled: true, average: 4.3, count: 12, reviews: [rev(1), rev(2)], next: null, me: null, ...over });
const reply = (body: unknown, status = 200) => new Response(body === null ? null : JSON.stringify(body), { status });
const USER = { status: "user" as const, providers: ["google" as const], user: { name: "Ana", email: "a@x.com", image: null } };

let fetchMock: ReturnType<typeof vi.fn>;
const route = (handler: (url: string, init?: RequestInit) => Response) => {
  fetchMock = vi.fn(async (url: string, init?: RequestInit) => handler(url, init));
  vi.stubGlobal("fetch", fetchMock);
};

beforeEach(() => {
  removeFromList("hades");
  contaStore.set({ status: "anon", providers: ["google"] });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Avaliações da comunidade", () => {
  it("média, contagem e cartões", async () => {
    route(() => reply(page()));
    render(<GameReviews slug="hades" game={GAME} />);
    expect(await screen.findByText("Texto 1")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Avaliações da comunidade" })).toBeInTheDocument();
    expect(screen.getByText("4,3")).toBeInTheDocument();
    expect(screen.getByText("12 avaliações")).toBeInTheDocument();
    expect(screen.getAllByText("20/12/2026")).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledWith("/api/avaliacoes?jogo=hades", expect.anything());
  });

  it("vazio e convite para entrar", async () => {
    route(() => reply(page({ average: null, count: 0, reviews: [] })));
    render(<GameReviews slug="hades" game={GAME} />);
    expect(await screen.findByText("Ninguém avaliou ainda.")).toBeInTheDocument();
    expect(screen.getByText("Entre para avaliar.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Entrar com Google" }));
    expect(signInWith).toHaveBeenCalledWith("google");
    expect(screen.queryByRole("button", { name: "Denunciar" })).not.toBeInTheDocument();
  });

  it("conectado sem ter zerado; marcar Zerei libera o formulário", async () => {
    contaStore.set(USER);
    route(() => reply(page({ me: { canReview: false, reason: "zerei", review: null } })));
    render(<GameReviews slug="hades" game={GAME} />);
    expect(await screen.findByText("Marque o jogo como Zerei na sua lista para avaliar.")).toBeInTheDocument();
    act(() => saveToList(GAME, "zerei"));
    expect(screen.getByRole("radiogroup", { name: "Sua nota" })).toBeInTheDocument();
  });

  it("publica: verificando, depois o seu cartão", async () => {
    contaStore.set(USER);
    let resolvePut: (r: Response) => void = () => {};
    route((url, init) => {
      if (init?.method === "PUT") return new Promise<Response>((r) => (resolvePut = r)) as unknown as Response;
      return reply(page({ me: { canReview: true, review: null } }));
    });
    render(<GameReviews slug="hades" game={GAME} />);
    fireEvent.click(await screen.findByRole("radio", { name: "5 estrelas" }));
    fireEvent.change(screen.getByLabelText("Por que essa nota?"), { target: { value: BODY } });
    expect(screen.getByText(`${BODY.length}/1000`)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Publicar avaliação" }));
    expect(screen.getByRole("button", { name: "Verificando…" })).toBeDisabled();
    const [, init] = fetchMock.mock.calls.find(([, i]) => (i as RequestInit | undefined)?.method === "PUT")!;
    expect(JSON.parse((init as RequestInit).body as string)).toEqual({ jogo: "hades", gameName: "Hades", stars: 5, body: BODY });
    await act(async () => resolvePut(reply({ review: rev(9, { author: "Ana", stars: 5, body: BODY, mine: true }) })));
    const mine = await screen.findByRole("article", { name: "Sua avaliação" });
    expect(within(mine).getByText(BODY)).toBeInTheDocument();
    expect(within(mine).getByRole("button", { name: "Editar" })).toBeInTheDocument();
  });

  it("recusa mostra o motivo e mantém o texto", async () => {
    contaStore.set(USER);
    route((url, init) =>
      init?.method === "PUT"
        ? reply({ error: "moderacao", message: "Sua avaliação foi barrada por conter conteúdo ofensivo ou perigoso. Reescreva sem isso." }, 422)
        : reply(page({ me: { canReview: true, review: null } })),
    );
    render(<GameReviews slug="hades" game={GAME} />);
    fireEvent.click(await screen.findByRole("radio", { name: "3 estrelas" }));
    fireEvent.change(screen.getByLabelText("Por que essa nota?"), { target: { value: BODY } });
    fireEvent.click(screen.getByRole("button", { name: "Publicar avaliação" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Sua avaliação foi barrada");
    expect(screen.getByLabelText("Por que essa nota?")).toHaveValue(BODY);
  });

  it("pede a nota antes de enviar", async () => {
    contaStore.set(USER);
    route(() => reply(page({ me: { canReview: true, review: null } })));
    render(<GameReviews slug="hades" game={GAME} />);
    fireEvent.change(await screen.findByLabelText("Por que essa nota?"), { target: { value: BODY } });
    fireEvent.click(screen.getByRole("button", { name: "Publicar avaliação" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Escolha de 1 a 5 estrelas.");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("a sua escondida mostra o aviso; editar e apagar", async () => {
    contaStore.set(USER);
    const mine = rev(5, { author: "Ana", body: BODY, mine: true, hidden: true });
    route((url, init) => (init?.method === "DELETE" ? reply(null, 204) : reply(page({ reviews: [mine, rev(1)], me: { canReview: true, review: mine } }))));
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<GameReviews slug="hades" game={GAME} />);
    expect(await screen.findByText("Em revisão: sua avaliação recebeu denúncias e está escondida até ser revisada.")).toBeInTheDocument();
    expect(screen.getAllByText(BODY)).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    expect(screen.getByLabelText("Por que essa nota?")).toHaveValue(BODY);
    expect(screen.getByRole("button", { name: "Salvar" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    fireEvent.click(screen.getByRole("button", { name: "Apagar" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/avaliacoes?jogo=hades", expect.objectContaining({ method: "DELETE" })));
    expect(await screen.findByRole("button", { name: "Publicar avaliação" })).toBeInTheDocument();
  });

  it("denunciar e ver mais", async () => {
    contaStore.set(USER);
    route((url, init) => {
      if (init?.method === "POST") return reply(null, 204);
      if (url.includes("antes=2")) return reply(page({ reviews: [rev(3)], next: null }));
      return reply(page({ next: 2, me: { canReview: false, reason: "zerei", review: null } }));
    });
    render(<GameReviews slug="hades" game={GAME} />);
    const first = await screen.findByRole("article", { name: "Avaliação de Pessoa 1" });
    fireEvent.click(within(first).getByRole("button", { name: "Denunciar" }));
    expect(await within(first).findByText("Denunciado")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/avaliacoes/denunciar", expect.objectContaining({ method: "POST", body: JSON.stringify({ id: 1 }) }));
    fireEvent.click(screen.getByRole("button", { name: "Ver mais avaliações" }));
    expect(await screen.findByText("Texto 3")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ver mais avaliações" })).not.toBeInTheDocument();
  });

  it("sem moderação ligada: só a lista", async () => {
    contaStore.set(USER);
    route(() => reply(page({ enabled: false, me: { canReview: true, review: null } })));
    render(<GameReviews slug="hades" game={GAME} />);
    expect(await screen.findByText("Texto 1")).toBeInTheDocument();
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
    expect(screen.queryByText("Entre para avaliar.")).not.toBeInTheDocument();
  });

  it("conta desligada: nada aparece", async () => {
    contaStore.set({ status: "off" });
    route(() => reply({ enabled: false, average: null, count: 0, reviews: [], next: null, me: null }));
    const { container } = render(<GameReviews slug="hades" game={GAME} />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });
});

describe("média depois de publicar", () => {
  it("publicar atualiza a média, a contagem e a pílula", async () => {
    contaStore.set(USER);
    let saved = false;
    route((url, init) => {
      if (init?.method === "PUT") {
        saved = true;
        return reply({ review: rev(9, { author: "Ana", stars: 5, body: BODY, mine: true }) });
      }
      return saved
        ? reply(page({ average: 5, count: 1, reviews: [rev(9, { author: "Ana", stars: 5, body: BODY, mine: true })], me: { canReview: true, review: rev(9, { mine: true }) } }))
        : reply(page({ average: null, count: 0, reviews: [], me: { canReview: true, review: null } }));
    });
    render(
      <>
        <ul>
          <CommunityPill slug="hades" />
        </ul>
        <GameReviews slug="hades" game={GAME} />
      </>,
    );
    expect(await screen.findByText("Ninguém avaliou ainda.")).toBeInTheDocument();
    expect(screen.queryByText("Comunidade")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "5 estrelas" }));
    fireEvent.change(screen.getByLabelText("Por que essa nota?"), { target: { value: BODY } });
    fireEvent.click(screen.getByRole("button", { name: "Publicar avaliação" }));
    expect(await screen.findByText("1 avaliação")).toBeInTheDocument();
    expect(screen.getAllByText("5,0")).toHaveLength(2);
    const pill = screen.getByRole("link", { name: /Comunidade/ });
    expect(pill).toHaveAttribute("href", "#avaliacoes");
    expect(pill).toHaveTextContent("5,0");
    expect(pill).toHaveTextContent("1 avaliação");
    // o seu cartão continua sendo o que acabou de salvar
    expect(within(screen.getByRole("article", { name: "Sua avaliação" })).getByText(BODY)).toBeInTheDocument();
  });
});
