import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { listStore, type ListItem } from "@/lib/browser/lista";
import { tierStore } from "@/lib/browser/tierList";
import { EMPTY_TIERS } from "@/lib/tierlist/tiers";
import { TierList } from "../TierList";

const cover = (id: string) => `https://images.igdb.com/igdb/image/upload/t_cover_big/${id}.jpg`;
const item = (id: number, slug: string, name: string, extra: Partial<ListItem> = {}): ListItem => ({
  id, slug, name, coverUrl: cover(`co${id}`), year: 2020, rating: 80, genres: [], platformFamilies: [], status: "zerei", addedAt: id, finishedAt: id, ...extra,
});

beforeEach(() => {
  act(() => {
    listStore.set({
      hades: item(1, "hades", "Hades"),
      celeste: item(2, "celeste", "Celeste"),
      ori: item(3, "ori", "Ori", { status: "quero" }),
    });
    tierStore.set(EMPTY_TIERS);
  });
});

const row = (tier: string) => screen.getByRole("region", { name: `Fileira ${tier}` });
const pool = () => screen.getByRole("region", { name: "Esperando nota" });

describe("tier list dos zerados", () => {
  it("sem nenhum zerado, explica como começar", () => {
    act(() => listStore.set({ ori: item(3, "ori", "Ori", { status: "quero" }) }));
    render(<TierList />);
    expect(screen.getByText("Marque jogos como Zerei para montar sua tier list.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para a Minha lista" })).toHaveAttribute("href", "/minha-lista");
  });

  it("só os zerados entram, esperando nota, do mais recente para o mais antigo", () => {
    render(<TierList />);
    expect(within(pool()).getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual(["Celeste", "Hades"]);
    expect(screen.queryByRole("button", { name: "Ori" })).toBeNull();
  });

  it("clica no jogo e depois na fileira; fica guardado no navegador", () => {
    render(<TierList />);
    fireEvent.click(screen.getByRole("button", { name: "Hades" }));
    expect(screen.getByRole("button", { name: "Hades" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Escolha a fileira de Hades.");
    fireEvent.click(screen.getByRole("button", { name: "Colocar Hades na fileira S" }));
    expect(within(row("S")).getByRole("button", { name: "Hades" })).toBeInTheDocument();
    expect(tierStore.get()?.S).toEqual(["hades"]);
    // Sem nada escolhido, as fileiras não oferecem botão.
    expect(screen.queryByRole("button", { name: /^Colocar/ })).toBeNull();
  });

  it("muda de fileira e pode voltar a esperar nota", () => {
    act(() => tierStore.set({ ...EMPTY_TIERS, S: ["hades"] }));
    render(<TierList />);
    fireEvent.click(within(row("S")).getByRole("button", { name: "Hades" }));
    fireEvent.click(screen.getByRole("button", { name: "Colocar Hades na fileira C" }));
    expect(within(row("C")).getByRole("button", { name: "Hades" })).toBeInTheDocument();
    fireEvent.click(within(row("C")).getByRole("button", { name: "Hades" }));
    fireEvent.click(screen.getByRole("button", { name: "Tirar Hades da tier list" }));
    expect(within(pool()).getByRole("button", { name: "Hades" })).toBeInTheDocument();
  });

  it("clicar de novo no jogo escolhido desfaz a escolha", () => {
    render(<TierList />);
    fireEvent.click(screen.getByRole("button", { name: "Hades" }));
    fireEvent.click(screen.getByRole("button", { name: "Hades" }));
    expect(screen.getByRole("button", { name: "Hades" })).toHaveAttribute("aria-pressed", "false");
  });

  it("no computador, dá para arrastar o jogo até a fileira", () => {
    render(<TierList />);
    const data = new Map<string, string>();
    const dataTransfer = { setData: (k: string, v: string) => data.set(k, v), getData: (k: string) => data.get(k) ?? "", effectAllowed: "", dropEffect: "" };
    fireEvent.dragStart(screen.getByRole("button", { name: "Celeste" }), { dataTransfer });
    fireEvent.dragOver(row("A"), { dataTransfer });
    fireEvent.drop(row("A"), { dataTransfer });
    expect(within(row("A")).getByRole("button", { name: "Celeste" })).toBeInTheDocument();
  });

  it("compartilhar só libera com algum jogo nas fileiras, e a imagem leva as capas", () => {
    render(<TierList />);
    expect(screen.getByRole("button", { name: "Compartilhar tier list" })).toBeDisabled();
    act(() => tierStore.set({ ...EMPTY_TIERS, S: ["hades"], B: ["celeste"] }));
    fireEvent.click(screen.getByRole("button", { name: "Compartilhar tier list" }));
    const img = within(screen.getByRole("dialog", { name: "Sua tier list" })).getByRole("img", { name: "Prévia da sua tier list" });
    expect(img).toHaveAttribute("src", "/api/og/tierlist?S=co1&B=co2");
  });
  describe("ordem dentro da fileira", () => {
    beforeEach(() => {
      act(() => {
        listStore.set({ hades: item(1, "hades", "Hades"), celeste: item(2, "celeste", "Celeste"), ori: item(3, "ori", "Ori") });
        tierStore.set({ ...EMPTY_TIERS, S: ["hades", "celeste", "ori"] });
      });
    });
    const names = () => within(row("S")).getAllByRole("button").filter((b) => b.hasAttribute("aria-pressed")).map((b) => b.getAttribute("aria-label"));

    it("com o jogo escolhido, as setas mudam a posição e ele continua escolhido", () => {
      render(<TierList />);
      fireEvent.click(screen.getByRole("button", { name: "Ori" }));
      fireEvent.click(screen.getByRole("button", { name: "Mover Ori para a esquerda" }));
      expect(names()).toEqual(["Hades", "Ori", "Celeste"]);
      expect(tierStore.get()?.S).toEqual(["hades", "ori", "celeste"]);
      expect(screen.getByRole("button", { name: "Ori" })).toHaveAttribute("aria-pressed", "true");
      fireEvent.click(screen.getByRole("button", { name: "Mover Ori para a direita" }));
      expect(names()).toEqual(["Hades", "Celeste", "Ori"]);
    });

    it("nas pontas, a seta daquele lado fica desativada", () => {
      render(<TierList />);
      fireEvent.click(screen.getByRole("button", { name: "Hades" }));
      expect(screen.getByRole("button", { name: "Mover Hades para a esquerda" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Pôr Hades em primeiro na fileira S" })).toBeDisabled();
      fireEvent.click(screen.getByRole("button", { name: "Hades" }));
      fireEvent.click(screen.getByRole("button", { name: "Ori" }));
      expect(screen.getByRole("button", { name: "Mover Ori para a direita" })).toBeDisabled();
    });

    it("põe o melhor da fileira em primeiro de uma vez", () => {
      render(<TierList />);
      fireEvent.click(screen.getByRole("button", { name: "Ori" }));
      fireEvent.click(screen.getByRole("button", { name: "Pôr Ori em primeiro na fileira S" }));
      expect(names()).toEqual(["Ori", "Hades", "Celeste"]);
    });

    it("as setas só aparecem para jogos que já estão numa fileira", () => {
      act(() => tierStore.set({ ...EMPTY_TIERS, S: ["hades"] }));
      render(<TierList />);
      fireEvent.click(screen.getByRole("button", { name: "Ori" }));
      expect(screen.queryByRole("button", { name: /Mover Ori/ })).toBeNull();
    });

    it("arrastando por cima de outra capa, o jogo entra antes dela", () => {
      render(<TierList />);
      const data = new Map<string, string>();
      const dataTransfer = { setData: (k: string, v: string) => data.set(k, v), getData: (k: string) => data.get(k) ?? "", effectAllowed: "", dropEffect: "" };
      fireEvent.dragStart(screen.getByRole("button", { name: "Ori" }), { dataTransfer });
      fireEvent.dragOver(screen.getByRole("button", { name: "Hades" }), { dataTransfer });
      fireEvent.drop(screen.getByRole("button", { name: "Hades" }), { dataTransfer });
      expect(names()).toEqual(["Ori", "Hades", "Celeste"]);
    });
  });
});
