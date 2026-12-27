import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { gostoStore } from "@/lib/browser/gosto";
import { listStore } from "@/lib/browser/lista";
import { myPlatformsStore } from "@/lib/browser/plataformas";
import { EMPTY_GOSTO } from "@/lib/perfil/gosto";
import { ParaVoceRow } from "../ParaVoceRow";

const g = (slug: string, genres = ["RPG"]) => ({ id: slug.length, slug, name: slug.toUpperCase(), coverUrl: null, year: 2020, rating: 90, genres, platformFamilies: [] });
const fetchMock = vi.fn();

beforeEach(() => {
  localStorage.clear();
  listStore.set({ salvo: { ...g("salvo"), status: "quero", addedAt: 1 } });
  myPlatformsStore.set(["nintendo"]);
  fetchMock.mockReset().mockResolvedValue(
    Response.json({ suggestions: [
      { game: g("hollow-knight"), reason: "Parecido com Celeste" },
      { game: g("fifa", ["Esporte"]), reason: "Parecido com Celeste" },
    ] }),
  );
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("fileira Para você", () => {
  it("com jogos amados, mostra parecidos nos seus consoles, sem os estilos dispensados", async () => {
    gostoStore.set({ ...EMPTY_GOSTO, evita: ["esporte"], amados: [{ id: 1, slug: "celeste", name: "Celeste", coverUrl: null }] });
    render(<ParaVoceRow />);
    expect(await screen.findByRole("link", { name: /HOLLOW-KNIGHT/ })).toBeInTheDocument();
    expect(screen.getByText("Para você")).toBeInTheDocument();
    expect(screen.getByText("Parecido com Celeste")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /FIFA/ })).toBeNull();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/match/parecidos");
    expect(JSON.parse(init.body)).toEqual({ jogos: ["celeste"], excluir: ["salvo"], plataformas: ["nintendo"] });
  });

  it("sem jogos amados, não aparece nem pede nada", async () => {
    gostoStore.set(EMPTY_GOSTO);
    const { container } = render(<ParaVoceRow />);
    await waitFor(() => expect(container).toBeEmptyDOMElement());
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("'Não curti' tira o jogo; no 3º do mesmo estilo pergunta e pode dispensar o estilo", async () => {
    gostoStore.set({ ...EMPTY_GOSTO, rejeicoes: { rpg: 2 }, amados: [{ id: 1, slug: "celeste", name: "Celeste", coverUrl: null }] });
    render(<ParaVoceRow />);
    fireEvent.click(await screen.findByRole("button", { name: "Não curti HOLLOW-KNIGHT" }));
    expect(screen.queryByRole("link", { name: /HOLLOW-KNIGHT/ })).toBeNull();
    expect(gostoStore.get()?.naoCurti).toEqual(["hollow-knight"]);
    expect(screen.getByText(/Quer ver menos RPG\?/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Dispensar RPG" }));
    expect(gostoStore.get()?.evita).toEqual(["rpg"]);
    expect(screen.queryByText(/Quer ver menos RPG\?/)).toBeNull();
  });

  it("'Continuar vendo' guarda a escolha e não pergunta mais", async () => {
    gostoStore.set({ ...EMPTY_GOSTO, rejeicoes: { rpg: 2 }, amados: [{ id: 1, slug: "celeste", name: "Celeste", coverUrl: null }] });
    render(<ParaVoceRow />);
    fireEvent.click(await screen.findByRole("button", { name: "Não curti HOLLOW-KNIGHT" }));
    fireEvent.click(screen.getByRole("button", { name: "Continuar vendo" }));
    expect(gostoStore.get()).toMatchObject({ evita: [], mantidos: ["rpg"] });
  });

  it("jogos marcados antes como 'não curti' não aparecem", async () => {
    gostoStore.set({ ...EMPTY_GOSTO, naoCurti: ["hollow-knight"], amados: [{ id: 1, slug: "celeste", name: "Celeste", coverUrl: null }] });
    render(<ParaVoceRow />);
    expect(await screen.findByRole("link", { name: /FIFA/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /HOLLOW-KNIGHT/ })).toBeNull();
  });
});
