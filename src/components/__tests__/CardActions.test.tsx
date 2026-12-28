import { fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import { clearCompare, compareStore, setCompare } from "@/lib/browser/comparar";
import { listStore, saveToList } from "@/lib/browser/lista";
import type { GameSummary } from "@/lib/catalog/types";
import { CardActions } from "../CardActions";
import { GameCard } from "../GameCard";

const ELDEN: GameSummary = {
  id: 1, slug: "elden-ring", name: "Elden Ring", coverUrl: null, year: 2022, rating: 95, genres: ["RPG"], platformFamilies: ["pc"],
};

beforeEach(() => {
  listStore.set({});
  clearCompare();
});

describe("CardActions", () => {
  it("salvar põe no Quero jogar, na vitrine (falta comprar), e troca o nome do botão", () => {
    render(<CardActions game={ELDEN} />);
    fireEvent.click(screen.getByRole("button", { name: "Salvar Elden Ring na lista" }));
    expect(listStore.get()?.["elden-ring"]?.status).toBe("desejo");
    fireEvent.click(screen.getByRole("button", { name: "Remover Elden Ring da lista" }));
    expect(listStore.get()).toEqual({});
  });

  it("etiqueta de preço marca como comprado (cartucho na estante); clicar de novo desfaz", () => {
    render(<CardActions game={ELDEN} />);
    expect(screen.queryByRole("button", { name: /comprado|estante/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Salvar Elden Ring na lista" }));
    fireEvent.click(screen.getByRole("button", { name: "Marcar Elden Ring como comprado" }));
    expect(listStore.get()?.["elden-ring"]?.status).toBe("quero");
    fireEvent.click(screen.getByRole("button", { name: "Elden Ring está na estante: desmarcar compra" }));
    expect(listStore.get()?.["elden-ring"]?.status).toBe("desejo");
  });

  it("jogando, pausado ou zerado não mostram a etiqueta de compra", () => {
    saveToList(ELDEN, "jogando");
    render(<CardActions game={ELDEN} />);
    expect(screen.queryByRole("button", { name: /comprado|estante/ })).toBeNull();
  });

  it("zerei marca o jogo como zerado; desmarcar volta para Jogando", () => {
    render(<CardActions game={ELDEN} />);
    fireEvent.click(screen.getByRole("button", { name: "Marcar Elden Ring como zerado" }));
    expect(listStore.get()?.["elden-ring"]?.status).toBe("zerei");
    expect(listStore.get()?.["elden-ring"]?.finishedAt).toEqual(expect.any(Number));
    fireEvent.click(screen.getByRole("button", { name: "Desmarcar Elden Ring como zerado" }));
    expect(listStore.get()?.["elden-ring"]?.status).toBe("jogando");
  });

  it("jogo não lançado: tem o coração, mas não o troféu", () => {
    render(<CardActions game={{ ...ELDEN, year: 2031, releaseDate: Date.UTC(2031, 0, 1) }} />);
    expect(screen.getByRole("button", { name: "Salvar Elden Ring na lista" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /como zerado/ })).not.toBeInTheDocument();
  });

  it("sem o coração, também sem o zerei", () => {
    render(<CardActions game={ELDEN} showSave={false} />);
    expect(screen.queryByRole("button", { name: "Marcar Elden Ring como zerado" })).not.toBeInTheDocument();
  });

  it("comparar adiciona e troca o nome do botão", () => {
    render(<CardActions game={ELDEN} />);
    fireEvent.click(screen.getByRole("button", { name: "Comparar Elden Ring" }));
    expect(compareStore.get()?.map((i) => i.slug)).toEqual(["elden-ring"]);
    expect(screen.getByRole("button", { name: "Tirar Elden Ring da comparação" })).not.toHaveAttribute("aria-pressed");
  });

  it("com 3 jogos escolhidos, o clique não adiciona", () => {
    setCompare([1, 2, 3].map((n) => ({ id: n, slug: `j${n}`, name: `J${n}`, coverUrl: null })));
    render(<CardActions game={ELDEN} />);
    fireEvent.click(screen.getByRole("button", { name: "Comparar Elden Ring" }));
    expect(compareStore.get()).toHaveLength(3);
  });

  it("card com capa: preguiçosa por padrão; 'eager' carrega primeiro (topo da página)", () => {
    const withCover = { ...ELDEN, coverUrl: "https://images.igdb.com/igdb/image/upload/t_cover_big/co1.jpg" };
    const { unmount } = render(<GameCard game={withCover} />);
    expect(screen.getByRole("img", { name: "Elden Ring" })).toHaveAttribute("loading", "lazy");
    unmount();
    render(<GameCard game={withCover} eager />);
    const img = screen.getByRole("img", { name: "Elden Ring" });
    expect(img).not.toHaveAttribute("loading", "lazy");
    expect(img).toHaveAttribute("fetchpriority", "high");
  });

  it("os botões ficam fora do link do card", () => {
    render(<GameCard game={ELDEN} />);
    const link = screen.getByRole("link");
    const button = screen.getByRole("button", { name: "Salvar Elden Ring na lista" });
    expect(link.contains(button)).toBe(false);
  });

  it("no servidor sai sem estado salvo", () => {
    saveToList(ELDEN, "zerei");
    const html = renderToString(<CardActions game={ELDEN} />);
    expect(html).toContain("Salvar Elden Ring na lista");
    expect(html).toContain("Comparar Elden Ring");
  });

  it("o coração não usa aria-pressed (o nome já muda) e os botões aparecem ao focar o card", () => {
    const { container } = render(<CardActions game={ELDEN} />);
    expect(screen.getByRole("button", { name: "Salvar Elden Ring na lista" })).not.toHaveAttribute("aria-pressed");
    expect((container.firstChild as HTMLElement).className).toContain("group-focus-within/card:opacity-100");
  });
});
