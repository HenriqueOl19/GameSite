import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listStore, saveToList } from "@/lib/browser/lista";
import { PriceHistory } from "../PriceHistory";
import { MyList } from "../MyList";

const res = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
let fetchMock: ReturnType<typeof vi.fn>;
const route = (h: (url: string) => Response) => {
  fetchMock = vi.fn(async (url: string) => h(String(url)));
  vi.stubGlobal("fetch", fetchMock);
};

const day = (d: number) => `2026-12-${String(d).padStart(2, "0")}`;
const POINTS = [
  ...[10, 11, 12, 13, 14, 15, 16].map((d) => ({ store: "steam", day: day(d), final: d >= 15 ? 4999 : 9999, initial: 9999 })),
  ...[10, 16].map((d) => ({ store: "gog", day: day(d), final: 8999, initial: 8999 })),
];
const SUMMARY = { days: 7, lowest: { final: 4999, store: "steam", day: day(16) }, usual: 9999, lowestNow: true };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("histórico de preços na página do jogo", () => {
  it("gráfico, legenda, resumo, selo e tabela", async () => {
    route(() => res({ since: day(10), points: POINTS, summary: SUMMARY }));
    render(<PriceHistory slug="hades" />);
    const section = await screen.findByRole("region", { name: "Histórico de preços" });
    expect(fetchMock).toHaveBeenCalledWith("/api/precos/historico?jogo=hades", expect.anything());
    expect(within(section).getByText("Menor preço dos últimos 90 dias")).toBeInTheDocument();
    expect(within(section).getByText(/R\$\s?49,99 na Steam, em 16\/12/)).toBeInTheDocument();
    expect(within(section).getByText(/R\$\s?99,99/, { selector: "dd" })).toBeInTheDocument();
    const legend = within(section).getByRole("list", { name: "Lojas" });
    expect(within(legend).getByText("Steam")).toBeInTheDocument();
    expect(within(legend).getByText("GOG")).toBeInTheDocument();
    const chart = within(section).getByRole("img", { name: /Histórico de preços de 10\/12 a 16\/12/ });
    expect(chart.querySelectorAll("path[data-store]")).toHaveLength(2);
    fireEvent.click(within(section).getByText("Ver os preços em tabela"));
    expect(within(section).getByRole("table")).toBeInTheDocument();
    expect(within(section).getAllByRole("row").length).toBeGreaterThan(5);
  });

  it("teclado move a leitura do dia, com todas as lojas", async () => {
    route(() => res({ since: day(10), points: POINTS, summary: SUMMARY }));
    render(<PriceHistory slug="hades" />);
    const focusable = await screen.findByLabelText("Navegar pelos dias do gráfico");
    fireEvent.focus(focusable);
    const readout = screen.getByTestId("price-readout");
    expect(readout).toHaveTextContent("16/12");
    expect(readout).toHaveTextContent("Steam");
    expect(readout).toHaveTextContent("GOG");
    fireEvent.keyDown(focusable, { key: "ArrowLeft" });
    expect(readout).toHaveTextContent("15/12");
    fireEvent.keyDown(focusable, { key: "Home" });
    expect(readout).toHaveTextContent("10/12");
    expect(readout).toHaveTextContent(/99,99/);
  });

  it("menos de 7 dias: só diz desde quando acompanha", async () => {
    route(() => res({ since: day(20), points: POINTS.slice(0, 2), summary: { ...SUMMARY, days: 2, lowestNow: false } }));
    render(<PriceHistory slug="hades" />);
    expect(await screen.findByText("Começamos a acompanhar este jogo em 20/12.")).toBeInTheDocument();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("sem histórico ou com erro: nada", async () => {
    route(() => res({ since: null, points: [], summary: null }));
    const { container } = render(<PriceHistory slug="hades" />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 10));
    expect(container).toBeEmptyDOMElement();
  });
});

describe("vale a pena comprar agora", () => {
  beforeEach(() => {
    // Só o relógio: o "hoje" fica fixo e o resto (promessas, waitFor) segue normal.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-20T12:00:00-03:00"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const steam = (prices: Record<number, number>) =>
    Object.entries(prices).map(([d, final]) => ({ store: "steam", day: day(Number(d)), final, initial: 9999 }));
  const summaryOf = (lowest: number) => ({ days: 7, lowest: { final: lowest, store: "steam", day: day(12) }, usual: 9999, lowestNow: false });

  it("no menor preço: bom momento, dizendo desde quando acompanhamos", async () => {
    route(() => res({ since: day(10), points: POINTS, summary: SUMMARY }));
    render(<PriceHistory slug="hades" />);
    const box = await screen.findByRole("region", { name: "Vale a pena comprar agora?" });
    expect(box).toHaveTextContent("Bom momento para comprar");
    expect(box).toHaveTextContent(/R\$\s?49,99 na Steam é o menor preço desde 10\/12\./);
  });

  it("no preço normal depois de promoção: talvez valha esperar", async () => {
    const points = steam({ 10: 9999, 11: 9999, 12: 4999, 13: 9999, 14: 9999, 15: 9999, 16: 9999 });
    route(() => res({ since: day(10), points, summary: summaryOf(4999) }));
    render(<PriceHistory slug="hades" />);
    const box = await screen.findByRole("region", { name: "Vale a pena comprar agora?" });
    expect(box).toHaveTextContent("Talvez valha esperar");
    expect(box).toHaveTextContent(/Hoje está no preço normal \(R\$\s?99,99\)\. Desde 10\/12 entrou em promoção 1 vez e chegou a R\$\s?49,99\./);
  });

  it("em promoção mas já esteve mais barato", async () => {
    const points = steam({ 10: 9999, 11: 9999, 12: 4999, 13: 9999, 14: 9999, 15: 7999, 16: 7999 });
    route(() => res({ since: day(10), points, summary: summaryOf(4999) }));
    render(<PriceHistory slug="hades" />);
    const box = await screen.findByRole("region", { name: "Vale a pena comprar agora?" });
    expect(box).toHaveTextContent("Em promoção, mas já esteve mais barato");
    expect(box).toHaveTextContent(/Hoje R\$\s?79,99 na Steam\. O menor preço desde 10\/12 foi R\$\s?49,99 na Steam, em 12\/12\./);
  });

  it("sem promoção no período: preço estável; com 90 dias de dados, fala dos últimos 90 dias", async () => {
    const points = [
      { store: "steam", day: "2026-09-01", final: 9999, initial: 9999 },
      ...steam({ 10: 9999, 11: 9999, 12: 9999, 13: 9999, 14: 9999, 15: 9999, 16: 9999 }),
    ];
    route(() => res({ since: "2026-06-01", points, summary: summaryOf(9999) }));
    render(<PriceHistory slug="hades" />);
    const box = await screen.findByRole("region", { name: "Vale a pena comprar agora?" });
    expect(box).toHaveTextContent("Preço estável");
    expect(box).toHaveTextContent("Não entrou em promoção nos últimos 90 dias, então esperar pode não adiantar.");
  });

  it("menos de 7 dias de dados: sem veredito", async () => {
    route(() => res({ since: day(15), points: POINTS.slice(5, 7), summary: { ...SUMMARY, days: 2 } }));
    render(<PriceHistory slug="hades" />);
    await screen.findByText(/Começamos a acompanhar/);
    expect(screen.queryByRole("region", { name: "Vale a pena comprar agora?" })).toBeNull();
  });
});

describe("lista de desejos", () => {
  beforeEach(() => listStore.set({}));

  it("marca o jogo que está no menor preço de 90 dias", async () => {
    route((url) => {
      if (url.startsWith("/api/precos/minimos")) return res({ slugs: ["hades"] });
      return res({ prices: [{ store: "steam", label: "Steam", url: "https://x", final: 4999, initial: 9999, discountPercent: 50, free: false }], subscriptions: [] });
    });
    const g = (id: number, slug: string, name: string) => ({ id, slug, name, coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: [] });
    saveToList(g(1, "hades", "Hades"), "desejo");
    saveToList(g(2, "celeste", "Celeste"), "desejo");
    render(<MyList />);
    const desejos = await screen.findByRole("region", { name: "Lista de desejos" });
    expect(await within(desejos).findByText("Menor preço em 90 dias")).toBeInTheDocument();
    expect(within(desejos).getAllByText("Menor preço em 90 dias")).toHaveLength(1);
    expect(fetchMock.mock.calls.some(([u]) => String(u).startsWith("/api/precos/minimos?jogos="))).toBe(true);
  });
});
