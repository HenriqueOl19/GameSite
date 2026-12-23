import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminPanel } from "../AdminPanel";

const HIDDEN = [{ id: 3, slug: "hades", gameName: "Hades", stars: 1, body: "Texto denunciado aqui", reports: 3, createdAt: Date.UTC(2026, 11, 20, 12) }];
const reply = (body: unknown, status = 200) => new Response(body === null ? null : JSON.stringify(body), { status });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("AdminPanel", () => {
  it("lista as escondidas e restaura", async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => (init?.method ? reply(null, 204) : reply({ hidden: HIDDEN })));
    vi.stubGlobal("fetch", fetchMock);
    render(<AdminPanel />);
    expect(await screen.findByText("Texto denunciado aqui")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Hades" })).toHaveAttribute("href", "/jogo/hades");
    expect(screen.getByText("3 denúncias")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Restaurar" }));
    await waitFor(() => expect(screen.queryByText("Texto denunciado aqui")).not.toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith("/api/admin/avaliacoes", expect.objectContaining({ method: "POST", body: JSON.stringify({ id: 3 }) }));
    expect(screen.getByText("Nada para revisar.")).toBeInTheDocument();
  });

  it("apagar pede confirmação", async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => (init?.method ? reply(null, 204) : reply({ hidden: HIDDEN })));
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    render(<AdminPanel />);
    const del = await screen.findByRole("button", { name: "Apagar" });
    fireEvent.click(del);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    fireEvent.click(del);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/admin/avaliacoes?id=3", expect.objectContaining({ method: "DELETE" })));
  });

  it("quem não é admin vê página não encontrada", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => reply({ error: "x" }, 404)));
    render(<AdminPanel />);
    expect(await screen.findByText("Página não encontrada.")).toBeInTheDocument();
  });
});

describe("AdminPanel — aba Fórum", () => {
  it("troca de aba e revisa tópicos e respostas", async () => {
    const FORUM = [
      { kind: "topic", id: 4, topicId: 4, slug: "hades", gameName: "Hades", title: "Tópico denunciado", excerpt: "Texto do tópico", reports: 3, createdAt: 1 },
      { kind: "reply", id: 9, topicId: 4, slug: "hades", gameName: "Hades", title: "Tópico denunciado", excerpt: "Resposta ruim aqui", reports: 4, createdAt: 2 },
    ];
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method) return reply(null, 204);
      return url.startsWith("/api/admin/forum") ? reply({ hidden: FORUM }) : reply({ hidden: [] });
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<AdminPanel />);
    expect(await screen.findByText("Nada para revisar.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Fórum" }));
    expect(screen.getByRole("tab", { name: "Fórum" })).toHaveAttribute("aria-selected", "true");
    expect(await screen.findByText("Resposta ruim aqui")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Hades — Tópico denunciado" })[0]).toHaveAttribute("href", "/jogo/hades/forum/4");
    expect(screen.getByText("Resposta")).toBeInTheDocument();
    expect(screen.getByText("4 denúncias")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Restaurar" })[1]);
    await waitFor(() => expect(screen.queryByText("Resposta ruim aqui")).not.toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith("/api/admin/forum", expect.objectContaining({ method: "POST", body: JSON.stringify({ kind: "reply", id: 9 }) }));
    vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Apagar" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/admin/forum?kind=topic&id=4", expect.objectContaining({ method: "DELETE" })));
  });
});
