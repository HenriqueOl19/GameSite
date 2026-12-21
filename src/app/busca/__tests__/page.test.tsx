import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const buscarJogos = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({ buscarJogos: (q: string, limit: number) => buscarJogos(q, limit) }));

import Page from "../page";

const renderPage = async (searchParams: Record<string, string>) =>
  render(await Page({ searchParams: Promise.resolve(searchParams) }));

beforeEach(() => {
  buscarJogos.mockReset().mockResolvedValue([]);
});

describe("página de resultados da busca", () => {
  it("sem termo ou com 1 letra pede mais letras e não busca", async () => {
    await renderPage({});
    expect(screen.getByText("Digite pelo menos 2 letras para buscar.")).toBeInTheDocument();
    await renderPage({ q: "a" });
    expect(buscarJogos).not.toHaveBeenCalled();
  });

  it("mostra estilos e jogos encontrados", async () => {
    buscarJogos.mockResolvedValue([
      { id: 1, slug: "dark-souls", name: "Dark Souls", coverUrl: null, year: 2011, rating: 89, genres: [], platformFamilies: [] },
    ]);
    await renderPage({ q: "souls" });
    expect(buscarJogos).toHaveBeenCalledWith("souls", 30);
    expect(screen.getByRole("heading", { name: "Estilos" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Soulslike" })).toHaveAttribute("href", "/estilo/soulslike");
    expect(screen.getByRole("heading", { name: "Jogos" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Dark Souls/ })).toHaveAttribute("href", "/jogo/dark-souls");
  });

  it("seção sem resultados não aparece", async () => {
    await renderPage({ q: "souls" });
    expect(screen.queryByRole("heading", { name: "Jogos" })).toBeNull();
    expect(screen.getByRole("heading", { name: "Estilos" })).toBeInTheDocument();
  });

  it("sem nenhum resultado mostra a mensagem com o termo", async () => {
    await renderPage({ q: "zzzzqq" });
    expect(screen.getByText('Nada encontrado para "zzzzqq".')).toBeInTheDocument();
  });

  it("se o IGDB falhar, ainda mostra os estilos", async () => {
    buscarJogos.mockRejectedValue(new Error("fora do ar"));
    await renderPage({ q: "souls" });
    expect(screen.getByRole("link", { name: "Soulslike" })).toBeInTheDocument();
    expect(screen.getByText("Não foi possível carregar os jogos agora.")).toBeInTheDocument();
    expect(screen.queryByText(/Nada encontrado/)).toBeNull();
  });
});
