import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

import { CompareAddGame } from "../CompareAddGame";

const game = (id: number, slug: string, name: string) => ({ id, slug, name, coverUrl: null, year: 2020, rating: null, genres: [], platformFamilies: [] });

beforeEach(() => {
  vi.useFakeTimers();
  push.mockReset();
  vi.stubGlobal("fetch", vi.fn(async () => ({ json: async () => ({ games: [game(1, "elden-ring", "Elden Ring"), game(2, "hades", "Hades")], styles: [] }) })));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const type = async (text: string) => {
  fireEvent.change(screen.getByRole("searchbox", { name: "Adicionar jogo à comparação" }), { target: { value: text } });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(300);
  });
};

describe("CompareAddGame", () => {
  it("busca e lista só jogos que ainda não estão na comparação", async () => {
    render(<CompareAddGame current={["elden-ring"]} />);
    await type("ha");
    expect(fetch).toHaveBeenCalledWith("/api/busca?q=ha");
    expect(screen.getByRole("button", { name: "Adicionar Hades (2020)" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Adicionar Elden Ring/ })).not.toBeInTheDocument();
  });

  it("escolher um jogo leva à comparação com ele no fim", async () => {
    render(<CompareAddGame current={["elden-ring"]} />);
    await type("ha");
    fireEvent.click(screen.getByRole("button", { name: "Adicionar Hades (2020)" }));
    expect(push).toHaveBeenCalledWith("/comparar?jogos=elden-ring,hades");
  });

  it("com menos de 2 letras não busca", async () => {
    render(<CompareAddGame current={[]} />);
    await type("h");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("sem resultados avisa", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ json: async () => ({ games: [], styles: [] }) })));
    render(<CompareAddGame current={[]} />);
    await type("xyz");
    expect(screen.getByText("Nenhum jogo encontrado.")).toBeInTheDocument();
  });
});
