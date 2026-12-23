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
