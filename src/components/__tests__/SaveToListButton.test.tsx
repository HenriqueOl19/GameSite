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
  it("jogo não lançado: só Quero jogar", () => {
    render(<SaveToListButton game={{ ...ELDEN, year: null, releaseDate: null }} />);
    fireEvent.click(screen.getByRole("button", { name: "Salvar na lista" }));
    expect(screen.getAllByRole("menuitemradio").map((i) => i.textContent)).toEqual(["Quero jogar"]);
  });

  it("Quero jogar põe na vitrine; ao lado aparece 'Comprei', que leva para a estante", () => {
    render(<SaveToListButton game={ELDEN} />);
    expect(screen.queryByRole("button", { name: /comprado|estante/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Salvar na lista" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Quero jogar" }));
    expect(listStore.get()?.["elden-ring"]?.status).toBe("desejo");
    fireEvent.click(screen.getByRole("button", { name: "Marcar Elden Ring como comprado" }));
    expect(listStore.get()?.["elden-ring"]?.status).toBe("quero");
    expect(screen.getByRole("button", { name: "Elden Ring está na estante: desmarcar compra" })).toHaveTextContent("Na estante");
    fireEvent.click(screen.getByRole("button", { name: /Quero jogar/ }));
    expect(screen.getByRole("menuitemradio", { name: "Quero jogar" })).toHaveAttribute("aria-checked", "true");
  });

  it("no comparador (compacto) não aparece o botão de compra", () => {
    saveToList(ELDEN, "desejo");
    render(<SaveToListButton game={ELDEN} compact />);
    expect(screen.queryByRole("button", { name: /comprado/ })).toBeNull();
  });

  it("abre o menu com as quatro situações", () => {
    render(<SaveToListButton game={ELDEN} />);
    const button = screen.getByRole("button", { name: "Salvar na lista" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByRole("menuitemradio").map((i) => i.textContent)).toEqual(["Quero jogar", "Jogando", "Pausado", "Zerei"]);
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
