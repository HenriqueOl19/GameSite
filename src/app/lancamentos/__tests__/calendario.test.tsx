import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getCalendario = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({ getCalendario: (now: unknown, p: unknown) => getCalendario(now, p) }));
vi.mock("@/components/FollowButton", () => ({
  FollowButton: ({ game, variant }: { game: { name: string }; variant: string }) => <button type="button">{`${variant}:${game.name}`}</button>,
}));

const getMyConsoles = vi.fn(async () => [] as string[]);
vi.mock("@/lib/plataformas/consolesServidor", () => ({ getMyConsoles: () => getMyConsoles() }));

import Page from "../calendario/page";

const game = (slug: string, release: object) => ({ id: slug.length, slug, name: slug.toUpperCase(), coverUrl: `https://img/${slug}.jpg`, year: 2027, rating: null, genres: [], platformFamilies: ["pc"], release });
const day = (iso: string) => ({ timestamp: Date.parse(iso) / 1000, year: 2027, month: 1, quarter: null, precision: "day" });

beforeEach(() => {
  getCalendario.mockReset().mockResolvedValue([
    game("alfa", day("2027-01-08T12:00:00Z")),
    game("beta", { timestamp: Date.parse("2027-01-31T12:00:00Z") / 1000, year: 2027, month: 1, quarter: null, precision: "month" }),
    game("gama", { timestamp: Date.parse("2027-06-30T12:00:00Z") / 1000, year: 2027, month: null, quarter: 2, precision: "quarter" }),
  ]);
});

describe("/lancamentos/calendario", () => {
  it("meses com os dias, jogos sem dia e 'Mais para frente', cada um com 'Me avise'", async () => {
    render(await Page({ searchParams: Promise.resolve({ plataforma: "pc" }) }));
    expect(getCalendario).toHaveBeenCalledWith(expect.any(Date), ["pc"]);
    expect(screen.getByRole("heading", { level: 1, name: "Calendário de lançamentos" })).toBeInTheDocument();
    const jan = screen.getByRole("region", { name: "Janeiro de 2027" });
    const dia = within(jan).getByRole("listitem", { name: "8 de janeiro, sex" });
    expect(within(dia).getByRole("link", { name: "ALFA" })).toHaveAttribute("href", "/jogo/alfa");
    expect(within(dia).getByRole("button", { name: "compact:ALFA" })).toBeInTheDocument();
    expect(within(jan).getByRole("heading", { name: "Sem dia definido" })).toBeInTheDocument();
    expect(within(jan).getByRole("link", { name: "BETA" })).toBeInTheDocument();
    const later = screen.getByRole("region", { name: "Mais para frente" });
    expect(within(later).getByRole("link", { name: "GAMA" })).toBeInTheDocument();
    expect(within(later).getByText("2º trimestre de 2027")).toBeInTheDocument();
  });

  it("vazio e erro", async () => {
    getCalendario.mockResolvedValue([]);
    render(await Page({ searchParams: Promise.resolve({}) }));
    expect(screen.getByText(/Nenhum lançamento encontrado/)).toBeInTheDocument();
    getCalendario.mockRejectedValue(new Error("x"));
    render(await Page({ searchParams: Promise.resolve({}) }));
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar o calendário agora.");
  });
});
