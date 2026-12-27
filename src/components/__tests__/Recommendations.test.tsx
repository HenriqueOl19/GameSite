import { render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { gostoStore } from "@/lib/browser/gosto";
import { EMPTY_GOSTO } from "@/lib/perfil/gosto";
import { Recommendations } from "../Recommendations";

const g = (slug: string, reason: string) => ({ id: slug.length, slug, name: slug.toUpperCase(), coverUrl: null, year: 2020, rating: 90, genres: [], platformFamilies: [], reason });

afterEach(() => {
  vi.unstubAllGlobals();
  gostoStore.set(EMPTY_GOSTO);
});

describe("Recomendados para você", () => {
  it("com 3 jogos ou mais, pede pelo gosto e mostra o motivo de cada um", async () => {
    const fetchMock = vi.fn(async () => Response.json({ games: [g("tunic", "Porque você curte Aventura")] }));
    vi.stubGlobal("fetch", fetchMock);
    render(<Recommendations slugs={["a", "b", "c"]} />);
    const region = await screen.findByRole("region", { name: "Recomendados para você" });
    expect(await within(region).findByRole("link", { name: /TUNIC/ })).toBeInTheDocument();
    expect(within(region).getByText("Porque você curte Aventura")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/recomendacoes", expect.objectContaining({ method: "POST", body: JSON.stringify({ jogos: ["a", "b", "c"] }) }));
  });

  it("com menos de 3 jogos, convida a salvar mais, sem chamar a rota", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<Recommendations slugs={["a", "b"]} />);
    expect(screen.getByText(/Salve pelo menos 3 jogos/)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sem resultado ou com erro, a fileira some", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 503 })));
    const { container } = render(<Recommendations slugs={["a", "b", "c"]} />);
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it("manda junto os estilos do perfil", async () => {
    gostoStore.set({ ...EMPTY_GOSTO, gosta: ["rpg"], evita: ["esporte"] });
    const fetchMock = vi.fn(async () => Response.json({ games: [] }));
    vi.stubGlobal("fetch", fetchMock);
    render(<Recommendations slugs={["a", "b", "c"]} />);
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/recomendacoes",
        expect.objectContaining({ body: JSON.stringify({ jogos: ["a", "b", "c"], gosta: ["rpg"], evita: ["esporte"] }) }),
      ),
    );
  });

  it("não mostra jogos marcados como 'não curti'", async () => {
    gostoStore.set({ ...EMPTY_GOSTO, naoCurti: ["tunic"] });
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ games: [g("tunic", "A"), g("hades", "B")] })));
    render(<Recommendations slugs={["a", "b", "c"]} />);
    expect(await screen.findByRole("link", { name: /HADES/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /TUNIC/ })).toBeNull();
  });
});
