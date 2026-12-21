import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeroCarousel } from "../HeroCarousel";
import type { TrendingGame } from "@/lib/catalog/catalog";

const game = (id: number): TrendingGame => ({
  id,
  slug: `j${id}`,
  name: `Jogo ${id}`,
  coverUrl: null,
  heroUrl: null,
  year: 2026,
  rating: 80,
  genres: ["RPG", "Aventura", "Estratégia"],
  platformFamilies: [],
});

const five = [1, 2, 3, 4, 5].map(game);

function mockReducedMotion(reduce: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: reduce && query.includes("reduce"),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    onchange: null,
    dispatchEvent: vi.fn(),
  }));
}

function activeSlide() {
  return screen.getAllByRole("group").find((el) => !el.hasAttribute("aria-hidden"));
}

beforeEach(() => {
  vi.useFakeTimers();
  mockReducedMotion(false);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("HeroCarousel", () => {
  it("mostra o slide 1 e troca a cada 6000 ms, voltando ao 1º depois do 5º", () => {
    render(<HeroCarousel games={five} />);
    expect(screen.getByRole("region", { name: "Destaques em alta" })).toHaveAttribute("aria-roledescription", "carrossel");
    expect(activeSlide()).toHaveAttribute("aria-label", "1 de 5: Jogo 1");
    expect(screen.getByRole("heading", { name: "Jogo 1" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ver jogo/ })).toHaveAttribute("href", "/jogo/j1");

    act(() => vi.advanceTimersByTime(6000));
    expect(activeSlide()).toHaveAttribute("aria-label", "2 de 5: Jogo 2");

    for (let i = 0; i < 4; i++) act(() => vi.advanceTimersByTime(6000));
    expect(activeSlide()).toHaveAttribute("aria-label", "1 de 5: Jogo 1");
  });

  it("clicar no pontinho 3 mostra o slide 3", () => {
    render(<HeroCarousel games={five} />);
    fireEvent.click(screen.getByRole("button", { name: "Ir para o destaque 3" }));
    expect(activeSlide()).toHaveAttribute("aria-label", "3 de 5: Jogo 3");
  });

  it("setas do teclado avançam e voltam", () => {
    render(<HeroCarousel games={five} />);
    const region = screen.getByRole("region", { name: "Destaques em alta" });
    fireEvent.keyDown(region, { key: "ArrowRight" });
    expect(activeSlide()).toHaveAttribute("aria-label", "2 de 5: Jogo 2");
    fireEvent.keyDown(region, { key: "ArrowLeft" });
    fireEvent.keyDown(region, { key: "ArrowLeft" });
    expect(activeSlide()).toHaveAttribute("aria-label", "5 de 5: Jogo 5");
  });

  it("o mouse em cima pausa e ao sair retoma", () => {
    render(<HeroCarousel games={five} />);
    const region = screen.getByRole("region", { name: "Destaques em alta" });
    fireEvent.mouseEnter(region);
    act(() => vi.advanceTimersByTime(12000));
    expect(activeSlide()).toHaveAttribute("aria-label", "1 de 5: Jogo 1");
    fireEvent.mouseLeave(region);
    act(() => vi.advanceTimersByTime(6000));
    expect(activeSlide()).toHaveAttribute("aria-label", "2 de 5: Jogo 2");
  });

  it("o botão de pausar alterna entre Pausar e Continuar destaques", () => {
    render(<HeroCarousel games={five} />);
    fireEvent.click(screen.getByRole("button", { name: "Pausar destaques" }));
    act(() => vi.advanceTimersByTime(12000));
    expect(activeSlide()).toHaveAttribute("aria-label", "1 de 5: Jogo 1");
    fireEvent.click(screen.getByRole("button", { name: "Continuar destaques" }));
    act(() => vi.advanceTimersByTime(6000));
    expect(activeSlide()).toHaveAttribute("aria-label", "2 de 5: Jogo 2");
  });

  it("com reduzir movimento ligado não troca sozinho, mas a navegação manual continua", () => {
    mockReducedMotion(true);
    render(<HeroCarousel games={five} />);
    act(() => vi.advanceTimersByTime(12000));
    expect(activeSlide()).toHaveAttribute("aria-label", "1 de 5: Jogo 1");
    fireEvent.click(screen.getByRole("button", { name: "Ir para o destaque 2" }));
    expect(activeSlide()).toHaveAttribute("aria-label", "2 de 5: Jogo 2");
  });

  it("sem jogos não renderiza nada", () => {
    const { container } = render(<HeroCarousel games={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("com 1 jogo não há pontinhos nem pausa, e não troca", () => {
    render(<HeroCarousel games={[game(1)]} />);
    expect(screen.queryByRole("button", { name: /Ir para o destaque/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /destaques/ })).toBeNull();
    act(() => vi.advanceTimersByTime(12000));
    expect(activeSlide()).toHaveAttribute("aria-label", "1 de 1: Jogo 1");
  });

  it("slides inativos ficam escondidos e fora do Tab", () => {
    render(<HeroCarousel games={five} />);
    const hidden = screen.getAllByRole("group", { hidden: true }).filter((el) => el.getAttribute("aria-hidden") === "true");
    expect(hidden).toHaveLength(4);
    for (const slide of hidden) {
      expect(slide.querySelector("a")).toHaveAttribute("tabindex", "-1");
    }
    expect(activeSlide()?.querySelector("a")).not.toHaveAttribute("tabindex");
  });

  it("clicar com o mouse num pontinho não trava a troca automática depois que o mouse sai", () => {
    render(<HeroCarousel games={five} />);
    const region = screen.getByRole("region", { name: "Destaques em alta" });
    fireEvent.mouseEnter(region);
    const dot = screen.getByRole("button", { name: "Ir para o destaque 3" });
    fireEvent.pointerDown(dot);
    dot.focus();
    fireEvent.click(dot);
    fireEvent.mouseLeave(region);
    act(() => vi.advanceTimersByTime(6000));
    expect(activeSlide()).toHaveAttribute("aria-label", "4 de 5: Jogo 4");
  });

  it("Continuar destaques retoma a troca mesmo com o foco no botão", () => {
    render(<HeroCarousel games={five} />);
    const pause = screen.getByRole("button", { name: "Pausar destaques" });
    pause.focus();
    fireEvent.click(pause);
    fireEvent.click(screen.getByRole("button", { name: "Continuar destaques" }));
    act(() => vi.advanceTimersByTime(6000));
    expect(activeSlide()).toHaveAttribute("aria-label", "2 de 5: Jogo 2");
  });

  it("trocar de slide pelo teclado com o foco em Ver jogo leva o foco ao link do novo slide", () => {
    render(<HeroCarousel games={five} />);
    const link1 = screen.getByRole("link", { name: /Ver jogo/ });
    link1.focus();
    fireEvent.keyDown(link1, { key: "ArrowRight" });
    expect(document.activeElement).toHaveAttribute("href", "/jogo/j2");
  });

  it("os pontinhos não animam a largura (só opacidade)", () => {
    render(<HeroCarousel games={five} />);
    const active = screen.getByRole("button", { name: "Ir para o destaque 1" });
    const other = screen.getByRole("button", { name: "Ir para o destaque 2" });
    for (const dot of [active, other]) {
      expect(dot).not.toHaveClass("transition-all");
      expect(dot).toHaveClass("w-6");
    }
  });

  it("a capa grande do destaque usa a versão em alta resolução", () => {
    const g = { ...game(1), coverUrl: "https://images.igdb.com/igdb/image/upload/t_cover_big/co1.jpg" };
    const { container } = render(<HeroCarousel games={[g]} />);
    const cover = container.querySelector('img[src*="co1"]');
    expect(cover).toHaveAttribute("src", "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co1.jpg");
  });
});
