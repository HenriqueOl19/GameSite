import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listStore, type ListItem } from "@/lib/browser/lista";
import { Ferias } from "../Ferias";

vi.mock("@/lib/browser/nuvem", () => ({ cloud: { saveItem: vi.fn(), removeItem: vi.fn() } }));

const H = 3600;
const it_ = (id: number, slug: string, status: ListItem["status"], extra: Partial<ListItem> = {}): ListItem => ({
  id, slug, name: slug.toUpperCase(), coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: [], status, addedAt: id, ...extra,
});
const TIMES: Record<number, number> = { 1: 20 * H, 2: 6 * H, 3: 3 * H, 4: 10 * H };

beforeEach(() => {
  act(() =>
    listStore.set({
      jogo1: it_(1, "jogando1", "jogando", { steamMinutes: 600 }),
      jogo2: it_(2, "fila-a", "quero", { position: 1 }),
      jogo3: it_(3, "fila-b", "quero", { position: 2 }),
      jogo4: it_(4, "fila-c", "quero", { position: 3 }),
      jogo5: it_(5, "sem-tempo", "quero", { position: 4 }),
    }),
  );
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const ids = new URL(url, "http://x").searchParams.get("ids")!.split(",").map(Number);
    return Response.json({ tempos: Object.fromEntries(ids.filter((i) => TIMES[i]).map((i) => [i, TIMES[i]])) });
  }));
});
afterEach(() => vi.unstubAllGlobals());

const setDays = (n: number) => fireEvent.change(screen.getByRole("spinbutton", { name: "Dias de folga" }), { target: { value: String(n) } });
const setHours = (n: number) => fireEvent.change(screen.getByRole("combobox", { name: "Horas por dia" }), { target: { value: String(n) } });

describe("Calculadora de férias", () => {
  it("monta o plano: jogando primeiro (descontando a Steam), depois a fila na ordem", async () => {
    render(<Ferias />);
    setDays(5);
    setHours(4);
    const plan = await screen.findByRole("list", { name: "Plano das férias" });
    const rows = within(plan).getAllByRole("listitem").map((li) => li.textContent);
    expect(rows[0]).toMatch(/Dias 1–3.*JOGANDO1.*10 h/);
    expect(rows[1]).toMatch(/Dias 3–4.*FILA-A.*6 h/);
    expect(rows[2]).toMatch(/Dia 5.*FILA-B.*3 h/);
    expect(rows[3]).toMatch(/Dia 5.*FILA-C.*10%/);
    expect(screen.getByRole("heading", { name: "Dá para zerar 3 jogos em 5 dias" })).toBeInTheDocument();
    expect(screen.getByText(/SEM-TEMPO/)).toBeInTheDocument();
  });

  it("sem os que estou jogando, começa pela fila; com tempo de sobra, sugere curtinhos", async () => {
    render(<Ferias />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Começar pelos jogos que estou jogando ou pausei" }));
    setDays(10);
    setHours(4);
    await screen.findByRole("list", { name: "Plano das férias" });
    expect(screen.getByRole("heading", { name: "Dá para zerar 3 jogos em 10 dias" })).toBeInTheDocument();
    expect(screen.getByText(/Sobram 21 h/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver jogos de até 20 h" })).toHaveAttribute("href", "/busca?duracao=20");
  });

  it("fila vazia: convida a salvar jogos", () => {
    act(() => listStore.set({}));
    render(<Ferias />);
    expect(screen.getByText(/Sua fila está vazia/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver jogos em alta" })).toHaveAttribute("href", "/em-alta");
  });

  it("os pausados entram depois dos que está jogando e antes da fila", async () => {
    act(() =>
      listStore.set({
        a: it_(4, "fila-c", "quero", { position: 1 }),
        b: it_(2, "pausado-a", "pausado"),
        c: it_(3, "jogando-b", "jogando"),
      }),
    );
    render(<Ferias />);
    const plan = await screen.findByRole("list", { name: "Plano das férias" });
    expect(within(plan).getAllByRole("link").map((l) => l.textContent)).toEqual(["JOGANDO-B", "PAUSADO-A", "FILA-C"]);
  });

  it("jogo não lançado fica de fora do plano", async () => {
    act(() =>
      listStore.set({
        a: it_(3, "fila-b", "quero", { position: 1, year: 2031, releaseDate: Date.UTC(2031, 0, 1) }),
        b: it_(2, "fila-a", "quero", { position: 2 }),
      }),
    );
    render(<Ferias />);
    const plan = await screen.findByRole("list", { name: "Plano das férias" });
    expect(within(plan).getAllByRole("link").map((l) => l.textContent)).toEqual(["FILA-A"]);
  });
});
