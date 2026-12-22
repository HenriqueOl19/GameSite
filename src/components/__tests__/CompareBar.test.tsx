import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearCompare, compareStore, setCompare } from "@/lib/browser/comparar";
import type { GameSummary } from "@/lib/catalog/types";

let pathname = "/";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

import { CardActions } from "../CardActions";
import { CompareBar } from "../CompareBar";

const ELDEN = { id: 1, slug: "elden-ring", name: "Elden Ring", coverUrl: null };
const HADES = { id: 2, slug: "hades", name: "Hades", coverUrl: null };

beforeEach(() => {
  pathname = "/";
  clearCompare();
});

describe("CompareBar", () => {
  it("com 0 jogos não aparece", () => {
    const { container } = render(<CompareBar />);
    expect(container).toBeEmptyDOMElement();
  });

  it("em /comparar não aparece", () => {
    setCompare([ELDEN, HADES]);
    pathname = "/comparar";
    const { container } = render(<CompareBar />);
    expect(container).toBeEmptyDOMElement();
  });

  it("com 1 jogo pede mais um e deixa 'Comparar agora' desativado", () => {
    setCompare([ELDEN]);
    render(<CompareBar />);
    const region = screen.getByRole("region", { name: "Comparação" });
    expect(region).toHaveTextContent("Escolha mais 1 jogo para comparar");
    expect(screen.getByRole("button", { name: "Tirar Elden Ring da comparação" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Comparar agora" })).toHaveAttribute("aria-disabled", "true");
    expect(region.querySelectorAll("[data-empty-slot]")).toHaveLength(2);
    expect(document.body.classList.contains("pb-28")).toBe(true);
  });

  it("com 2 jogos 'Comparar agora' leva à página de comparação", () => {
    setCompare([ELDEN, HADES]);
    render(<CompareBar />);
    expect(screen.getByRole("link", { name: "Comparar agora" })).toHaveAttribute("href", "/comparar?jogos=elden-ring,hades");
  });

  it("Tirar e Limpar mexem na seleção", () => {
    setCompare([ELDEN, HADES]);
    render(<CompareBar />);
    fireEvent.click(screen.getByRole("button", { name: "Tirar Elden Ring da comparação" }));
    expect(compareStore.get()).toEqual([HADES]);
    fireEvent.click(screen.getByRole("button", { name: "Limpar" }));
    expect(compareStore.get()).toEqual([]);
    expect(screen.queryByRole("region", { name: "Comparação" })).not.toBeInTheDocument();
    expect(document.body.classList.contains("pb-28")).toBe(false);
  });

  it("o 4º clique num card mostra o aviso na barra", () => {
    setCompare([ELDEN, HADES, { id: 3, slug: "celeste", name: "Celeste", coverUrl: null }]);
    const game: GameSummary = { id: 4, slug: "zelda", name: "Zelda", coverUrl: null, year: null, rating: null, genres: [], platformFamilies: [] };
    render(<><CardActions game={game} /><CompareBar /></>);
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Comparar Zelda" }));
    });
    expect(screen.getByRole("status")).toHaveTextContent("Você já escolheu 3 jogos. Tire um para adicionar outro.");
  });
});
