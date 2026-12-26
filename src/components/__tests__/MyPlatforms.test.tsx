import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { myPlatformsStore, platformPromptStore } from "@/lib/browser/plataformas";
import { MyPlatformsPicker } from "../plataformas/MyPlatformsPicker";
import { PlatformPrompt } from "../plataformas/PlatformPrompt";
import { MyPlatformRows } from "../plataformas/MyPlatformRows";

vi.mock("@/lib/browser/nuvem", () => ({ cloud: { savePlatforms: vi.fn(), saveItem: vi.fn(), removeItem: vi.fn() } }));

const game = (i: number) => ({ id: i, slug: `j${i}`, name: `Jogo ${i}`, coverUrl: null, year: 2026, rating: 80, genres: [], platformFamilies: ["playstation"] });

beforeEach(() => {
  act(() => {
    myPlatformsStore.set([]);
    platformPromptStore.set(false);
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("Meus consoles", () => {
  it("o seletor marca e desmarca com botões de alternar", () => {
    render(<MyPlatformsPicker />);
    const ps = screen.getByRole("button", { name: "PlayStation" });
    expect(ps).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(ps);
    expect(ps).toHaveAttribute("aria-pressed", "true");
    expect(myPlatformsStore.get()).toEqual(["playstation"]);
    fireEvent.click(ps);
    expect(myPlatformsStore.get()).toEqual([]);
  });

  it("convite na página inicial: escolher e confirmar fecha; também dá para recusar", () => {
    const { unmount } = render(<PlatformPrompt />);
    const prompt = screen.getByRole("region", { name: "Em quais plataformas você joga?" });
    fireEvent.click(within(prompt).getByRole("button", { name: "Xbox" }));
    fireEvent.click(within(prompt).getByRole("button", { name: "Pronto" }));
    expect(screen.queryByRole("region", { name: "Em quais plataformas você joga?" })).toBeNull();
    expect(platformPromptStore.get()).toBe(true);
    unmount();

    act(() => platformPromptStore.set(false));
    act(() => myPlatformsStore.set([]));
    render(<PlatformPrompt />);
    fireEvent.click(screen.getByRole("button", { name: "Agora não" }));
    expect(screen.queryByRole("region", { name: "Em quais plataformas você joga?" })).toBeNull();
  });

  it("convite não aparece para quem já marcou consoles", () => {
    act(() => myPlatformsStore.set(["pc"]));
    render(<PlatformPrompt />);
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("fileira Em alta no console de cada plataforma marcada (até 2)", async () => {
    const urls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      urls.push(url);
      return Response.json({ games: [game(1), game(2)] });
    }));
    act(() => myPlatformsStore.set(["pc", "playstation", "xbox"]));
    render(<MyPlatformRows />);
    expect(await screen.findByRole("heading", { name: "Em alta no PC" })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Em alta no PlayStation" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Em alta no Xbox" })).toBeNull();
    expect(urls).toEqual(["/api/em-alta?plataforma=pc", "/api/em-alta?plataforma=playstation"]);
  });

  it("sem consoles marcados, nenhuma fileira", () => {
    vi.stubGlobal("fetch", vi.fn());
    const { container } = render(<MyPlatformRows />);
    expect(container).toBeEmptyDOMElement();
  });
});
