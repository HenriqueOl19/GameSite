import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameLists } from "../GameLists";
import { ProfileLists } from "../ProfileLists";

const L = (id: number, title: string, isPublic = true) => ({ id, slug: "x", title, author: "Ana S.", authorHandle: "ana-s-1", gameCount: 3, likes: 2, covers: [], isPublic, hidden: false, updatedAt: 1 });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Aparece nas listas", () => {
  it("mostra as listas com o jogo", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ lists: [L(1, "Co-op no sofá")] })));
    render(<GameLists slug="overcooked" gameName="Overcooked" />);
    expect(await screen.findByRole("link", { name: /Co-op no sofá/ })).toHaveAttribute("href", "/listas/1-co-op-no-sofa");
  });
  it("sem listas, convida a criar", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ lists: [] })));
    render(<GameLists slug="overcooked" gameName="Overcooked" />);
    expect(await screen.findByText(/Overcooked ainda não está em nenhuma lista/)).toBeInTheDocument();
  });
});

describe("listas no perfil", () => {
  it("na própria conta mostra Só eu e as curtidas", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => (url.includes("minhas") ? Response.json({ mine: [], liked: [L(9, "Indies curtos")] }) : Response.json({ lists: [L(2, "Rascunho", false)], mine: true }))),
    );
    render(<ProfileLists handle="ana-s-1" />);
    expect(await screen.findByText("Só eu")).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: /Indies curtos/ })).toBeInTheDocument();
  });
  it("perfil de outra pessoa sem listas não mostra nada", async () => {
    const fetchMock = vi.fn(async () => Response.json({ lists: [], mine: false }));
    vi.stubGlobal("fetch", fetchMock);
    const { container } = render(<ProfileLists handle="bia-1" />);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });
});
