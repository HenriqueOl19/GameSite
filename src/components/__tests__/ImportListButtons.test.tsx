import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listStore, saveToList } from "@/lib/browser/lista";
import { ImportListButtons } from "../ImportListButtons";

const game = (n: number, slug: string) => ({ id: n, slug, name: slug, coverUrl: null, year: null, rating: null, genres: [], platformFamilies: [] });
const shared = [
  { ...game(1, "elden-ring"), status: "zerei" as const },
  { ...game(2, "hades"), status: "jogando" as const },
];

beforeEach(() => {
  listStore.set({});
  saveToList(game(1, "elden-ring"), "quero");
  saveToList(game(9, "celeste"), "quero");
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("ImportListButtons", () => {
  it("juntar mantém a situação de quem já estava e adiciona os novos", () => {
    render(<ImportListButtons items={shared} />);
    fireEvent.click(screen.getByRole("button", { name: "Juntar à minha lista" }));
    const list = listStore.get()!;
    expect(list["elden-ring"].status).toBe("quero");
    expect(list.hades.status).toBe("jogando");
    expect(list.celeste).toBeDefined();
    expect(screen.getByRole("status")).toHaveTextContent("Pronto!");
    expect(screen.getByRole("link", { name: "Ver minha lista" })).toHaveAttribute("href", "/minha-lista");
  });

  it("substituir pede confirmação; cancelar não muda nada", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<ImportListButtons items={shared} />);
    fireEvent.click(screen.getByRole("button", { name: "Substituir a minha" }));
    expect(confirm).toHaveBeenCalled();
    expect(Object.keys(listStore.get()!)).toEqual(["elden-ring", "celeste"]);
  });

  it("substituir confirmado troca a lista", () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<ImportListButtons items={shared} />);
    fireEvent.click(screen.getByRole("button", { name: "Substituir a minha" }));
    const list = listStore.get()!;
    expect(Object.keys(list).sort()).toEqual(["elden-ring", "hades"]);
    expect(list["elden-ring"].status).toBe("zerei");
  });
});
