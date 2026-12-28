import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { listStore, saveToList } from "@/lib/browser/lista";
import type { GameSummary } from "@/lib/catalog/types";
import { SaveToListButton } from "../SaveToListButton";

const ELDEN: GameSummary = {
  id: 1, slug: "elden-ring", name: "Elden Ring", coverUrl: null, year: 2022, rating: 95, genres: [], platformFamilies: [],
};

beforeEach(() => {
  listStore.set({});
});

describe("SaveToListButton", () => {
  it("jogo não lançado: só Quero jogar e Lista de desejos", () => {
    render(<SaveToListButton game={{ ...ELDEN, year: null, releaseDate: null }} />);
    fireEvent.click(screen.getByRole("button", { name: "Salvar na lista" }));
    expect(screen.getAllByRole("menuitemradio").map((i) => i.textContent)).toEqual(["Quero jogar", "Lista de desejos"]);
  });

  it("abre o menu com as cinco situações", () => {
    render(<SaveToListButton game={ELDEN} />);
    const button = screen.getByRole("button", { name: "Salvar na lista" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByRole("menuitemradio").map((i) => i.textContent)).toEqual(["Quero jogar", "Jogando", "Pausado", "Lista de desejos", "Zerei"]);
    expect(screen.queryByRole("menuitem", { name: "Remover da lista" })).not.toBeInTheDocument();
  });

  it("escolher 'Jogando' salva, fecha o menu e mostra a situação", () => {
    render(<SaveToListButton game={ELDEN} />);
    fireEvent.click(screen.getByRole("button", { name: "Salvar na lista" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Jogando" }));
    expect(listStore.get()?.["elden-ring"]?.status).toBe("jogando");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Jogando/ })).toBeInTheDocument();
  });

  it("com o jogo salvo, o menu tem 'Remover da lista'", () => {
    saveToList(ELDEN, "zerei");
    render(<SaveToListButton game={ELDEN} />);
    fireEvent.click(screen.getByRole("button", { name: /Zerei/ }));
    expect(screen.getByRole("menuitemradio", { name: "Zerei" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("menuitem", { name: "Remover da lista" }));
    expect(listStore.get()).toEqual({});
  });

  it("Esc fecha e devolve o foco ao botão", () => {
    render(<SaveToListButton game={ELDEN} />);
    const button = screen.getByRole("button", { name: "Salvar na lista" });
    fireEvent.click(button);
    expect(screen.getByRole("menuitemradio", { name: "Quero jogar" })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });
});
