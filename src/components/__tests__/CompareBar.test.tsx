import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearCompare, compareNoticeStore, compareStore, setCompare } from "@/lib/browser/comparar";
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
    const disabled = screen.getByRole("link", { name: "Comparar agora" });
    expect(disabled).toHaveAttribute("aria-disabled", "true");
    expect(disabled).toHaveAttribute("tabindex", "0");
    expect(region.querySelectorAll("[data-empty-slot]")).toHaveLength(2);
    expect(document.body.dataset.compareBar).toBe("on");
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
    expect(document.body.dataset.compareBar).toBeUndefined();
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

  describe("aviso de 3 jogos", () => {
    const full = () => {
      setCompare([ELDEN, HADES, { id: 3, slug: "celeste", name: "Celeste", coverUrl: null }]);
      const game: GameSummary = { id: 4, slug: "zelda", name: "Zelda", coverUrl: null, year: null, rating: null, genres: [], platformFamilies: [] };
      return game;
    };
    afterEach(() => {
      vi.useRealTimers();
    });

    it("some sozinho depois de alguns segundos", () => {
      vi.useFakeTimers();
      const game = full();
      render(<><CardActions game={game} /><CompareBar /></>);
      act(() => {
        fireEvent.click(screen.getByRole("button", { name: "Comparar Zelda" }));
      });
      expect(screen.getByRole("status")).toHaveTextContent("Você já escolheu 3 jogos");
      act(() => {
        vi.advanceTimersByTime(5000);
      });
      expect(screen.getByRole("status")).toBeEmptyDOMElement();
    });

    it("repetir o clique gera um aviso novo (anunciado de novo)", () => {
      const game = full();
      render(<><CardActions game={game} /><CompareBar /></>);
      act(() => {
        fireEvent.click(screen.getByRole("button", { name: "Comparar Zelda" }));
      });
      const first = screen.getByRole("status").firstElementChild;
      act(() => {
        fireEvent.click(screen.getByRole("button", { name: "Comparar Zelda" }));
      });
      expect(screen.getByRole("status").firstElementChild).not.toBe(first);
      expect(compareNoticeStore.get()?.text).toBe("Você já escolheu 3 jogos. Tire um para adicionar outro.");
    });

    it("trocar de página apaga o aviso", () => {
      const game = full();
      const { rerender } = render(<><CardActions game={game} /><CompareBar /></>);
      act(() => {
        fireEvent.click(screen.getByRole("button", { name: "Comparar Zelda" }));
      });
      pathname = "/em-alta";
      rerender(<><CardActions game={game} /><CompareBar /></>);
      expect(screen.getByRole("status")).toBeEmptyDOMElement();
    });
  });
});
