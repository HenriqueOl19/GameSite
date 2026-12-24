import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const signInWith = vi.fn<(p: string) => Promise<void>>(async () => {});
vi.mock("@/lib/browser/authClient", () => ({ signInWith: (p: string) => signInWith(p), signOutAuth: vi.fn(), deleteAuthUser: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

import { contaStore } from "@/lib/browser/conta";
import { resetFollowsForTests } from "@/lib/browser/seguir";
import { FollowButton } from "../FollowButton";
import { NotificationBell } from "../NotificationBell";

const USER = { name: "Ana Souza", email: "ana@x.com", image: null };
const NOTICES = [
  { id: 2, kind: "resposta", text: "Bia R. respondeu ao seu tópico “Chefe”", href: "/jogo/hades/forum/1#resposta-5", image: null, createdAt: Date.now() - 60_000, read: false },
  { id: 1, kind: "alvo", text: "Hades chegou a R$ 50,00 (seu alvo: R$ 60,00)", href: "/jogo/hades", image: "https://img/h.jpg", createdAt: Date.now() - 3_600_000, read: true },
];
let fetchMock: ReturnType<typeof vi.fn>;

function respond(handlers: Record<string, (init?: RequestInit) => unknown>) {
  fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const key = Object.keys(handlers).find((k) => url.startsWith(k));
    if (!key) return new Response("{}", { status: 404 });
    const body = handlers[key](init);
    return body === null ? new Response(null, { status: 204 }) : Response.json(body);
  });
  vi.stubGlobal("fetch", fetchMock);
}

beforeEach(() => {
  signInWith.mockClear();
  resetFollowsForTests();
  contaStore.set({ status: "loading" });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("sininho", () => {
  it("sem conta conectada não aparece", () => {
    respond({});
    contaStore.set({ status: "anon", providers: ["google"] });
    const { container } = render(<NotificationBell />);
    expect(container).toBeEmptyDOMElement();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("mostra os não lidos, abre a lista e marca como lidos", async () => {
    respond({ "/api/avisos/lidos": () => null, "/api/avisos": () => ({ items: NOTICES, unread: 1 }) });
    contaStore.set({ status: "user", providers: ["google"], user: USER });
    render(<NotificationBell />);
    const bell = await screen.findByRole("button", { name: "Avisos, 1 não lido" });
    fireEvent.click(bell);
    const panel = screen.getByRole("dialog", { name: "Avisos" });
    expect(within(panel).getByRole("link", { name: /Bia R\. respondeu/ })).toHaveAttribute("href", "/jogo/hades/forum/1#resposta-5");
    expect(within(panel).getByRole("link", { name: "Ver todos os avisos" })).toHaveAttribute("href", "/avisos");
    fireEvent.click(within(panel).getByRole("button", { name: "Marcar como lidos" }));
    expect(screen.getByRole("button", { name: "Avisos" })).toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/avisos/lidos", expect.objectContaining({ method: "POST", body: "{}" })));
  });

  it("sem avisos explica como receber", async () => {
    respond({ "/api/avisos": () => ({ items: [], unread: 0 }) });
    contaStore.set({ status: "user", providers: ["google"], user: USER });
    render(<NotificationBell />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "Avisos" }));
    expect(await screen.findByText(/Nenhum aviso por enquanto/)).toBeInTheDocument();
  });

  it("procura avisos novos de 5 em 5 minutos", async () => {
    vi.useFakeTimers();
    try {
      respond({ "/api/avisos": () => ({ items: [], unread: 0 }) });
      contaStore.set({ status: "user", providers: ["google"], user: USER });
      render(<NotificationBell />);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await act(async () => {
        vi.advanceTimersByTime(5 * 60_000);
      });
      expect(fetchMock).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("botão Seguir", () => {
  const GAME = { slug: "hades-ii", name: "Hades II", coverUrl: null };

  it("conectado: segue e deixa de seguir", async () => {
    const puts: unknown[] = [];
    respond({
      "/api/seguir": (init) => {
        if (init?.method === "PUT") {
          const b = JSON.parse(String(init.body));
          puts.push(b);
          return { following: b.on };
        }
        return { follows: [] };
      },
    });
    contaStore.set({ status: "user", providers: ["google"], user: USER });
    render(<FollowButton game={GAME} />);
    const btn = await screen.findByRole("button", { name: "Seguir Hades II" });
    await waitFor(() => expect(btn).toBeEnabled());
    fireEvent.click(btn);
    expect(await screen.findByRole("button", { name: "Deixar de seguir Hades II" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Deixar de seguir Hades II" }));
    await screen.findByRole("button", { name: "Seguir Hades II" });
    await waitFor(() => expect(puts).toEqual([{ jogo: "hades-ii", on: true }, { jogo: "hades-ii", on: false }]));
  });

  it("desfaz e avisa quando o servidor recusa", async () => {
    respond({ "/api/seguir": (init) => (init?.method === "PUT" ? undefined : { follows: [] }) });
    fetchMock.mockImplementation(async (_url: string, init?: RequestInit) =>
      init?.method === "PUT" ? new Response("{}", { status: 503 }) : Response.json({ follows: [] }),
    );
    contaStore.set({ status: "user", providers: ["google"], user: USER });
    render(<FollowButton game={GAME} variant="compact" />);
    const btn = await screen.findByRole("button", { name: "Me avise quando Hades II lançar" });
    await waitFor(() => expect(btn).toBeEnabled());
    fireEvent.click(btn);
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para salvar agora");
    expect(screen.getByRole("button", { name: "Me avise quando Hades II lançar" })).toHaveTextContent("Me avise");
  });

  it("sem conta: pede para entrar", async () => {
    respond({});
    contaStore.set({ status: "anon", providers: ["google"] });
    render(<FollowButton game={GAME} />);
    fireEvent.click(screen.getByRole("button", { name: "Seguir Hades II" }));
    const dialog = screen.getByRole("dialog", { name: "Entre para seguir" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Entrar com Google" }));
    await waitFor(() => expect(signInWith).toHaveBeenCalledWith("google"));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("com a conta desligada não aparece", () => {
    contaStore.set({ status: "off" });
    const { container } = render(<FollowButton game={GAME} />);
    expect(container).toBeEmptyDOMElement();
  });
});
