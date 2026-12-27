import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listStore, saveToList } from "@/lib/browser/lista";
import type { GameSummary } from "@/lib/catalog/types";
import { MyList } from "../MyList";

const game = (id: number, slug: string, name: string, rating: number | null = 80): GameSummary => ({
  id, slug, name, coverUrl: null, year: 2020, rating, genres: [], platformFamilies: [],
});

beforeEach(() => {
  listStore.set({});
  const now = vi.spyOn(Date, "now");
  now.mockReturnValue(1);
  saveToList(game(1, "longo", "Longo", 70), "quero");
  now.mockReturnValue(2);
  saveToList(game(2, "curto", "Curto", 90), "quero");
  now.mockReturnValue(3);
  saveToList(game(3, "sem-tempo", "Sem tempo", null), "quero");
  now.mockRestore();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url.startsWith("/api/tempos") ? Response.json({ tempos: { 1: 3_600_000, 2: 7 * 3600 } }) : new Response("{}", { status: 404 }),
    ),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const names = () =>
  within(screen.getByRole("region", { name: "Quero jogar" }))
    .getAllByRole("listitem")
    .map((li) => within(li).getByRole("button").getAttribute("aria-label") ?? "");
const pick = (name: string) => fireEvent.click(within(screen.getByRole("region", { name: "Quero jogar" })).getByRole("button", { name }));

describe("ordem do Quero jogar", () => {
  it("na minha ordem, o primeiro é o Próximo e as setas mudam a posição", () => {
    render(<MyList />);
    expect(names()[0]).toMatch(/Longo/);
    const quero = screen.getByRole("region", { name: "Quero jogar" });
    expect(within(quero).getByText("Próximo")).toBeInTheDocument();
    expect(within(quero).getByRole("button", { name: "Subir Longo" })).toBeDisabled();
    pick("Sem tempo");
    expect(within(quero).queryByText("Próximo")).toBeNull();
    expect(within(quero).getByRole("button", { name: "Descer Sem tempo" })).toBeDisabled();
    pick("Curto");
    fireEvent.click(within(quero).getByRole("button", { name: "Subir Curto" }));
    expect(names().map((n) => n.replace(/\d.*/, ""))[0]).toMatch(/Curto/);
  });

  it("mostra o tempo para zerar (∞ para jogos sem fim)", async () => {
    render(<MyList />);
    const quero = screen.getByRole("region", { name: "Quero jogar" });
    pick("Curto");
    expect(await within(quero).findByText("~7 h")).toBeInTheDocument();
    pick("Longo");
    expect(within(quero).getByLabelText("Tempo para zerar: mais de 400 horas")).toHaveTextContent("∞");
  });

  it("mais curtos primeiro (sem tempo vai para o fim) e mais bem avaliados, sem setas", async () => {
    render(<MyList />);
    const quero = screen.getByRole("region", { name: "Quero jogar" });
    pick("Curto");
    await within(quero).findByText("~7 h");
    fireEvent.change(within(quero).getByLabelText("Ordenar Quero jogar"), { target: { value: "curtos" } });
    await waitFor(() => expect(names().map((n) => n.match(/Curto|Longo|Sem tempo/)?.[0])).toEqual(["Curto", "Longo", "Sem tempo"]));
    expect(within(quero).queryByRole("button", { name: /Subir/ })).toBeNull();
    expect(within(quero).queryByText("Próximo")).toBeNull();
    fireEvent.change(within(quero).getByLabelText("Ordenar Quero jogar"), { target: { value: "nota" } });
    expect(names().map((n) => n.match(/Curto|Longo|Sem tempo/)?.[0])).toEqual(["Curto", "Longo", "Sem tempo"]);
  });
});
