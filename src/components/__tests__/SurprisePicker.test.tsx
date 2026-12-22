import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { listStore, saveToList } from "@/lib/browser/lista";
import { clearRecent, recordView } from "@/lib/browser/vistos";
import type { GameSummary } from "@/lib/catalog/types";
import { SurprisePicker } from "../SurprisePicker";

const game = (slug: string): GameSummary => ({ id: slug.length, slug, name: slug, coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: [] });
const link = () => screen.getByRole("link", { name: "Me surpreenda" });

beforeEach(() => {
  listStore.set({});
  clearRecent();
});

describe("SurprisePicker", () => {
  it("escolhe a plataforma do sorteio", () => {
    render(<SurprisePicker />);
    expect(screen.getByRole("button", { name: "Todas" })).toHaveAttribute("aria-pressed", "true");
    expect(link()).toHaveAttribute("href", "/surpresa");
    fireEvent.click(screen.getByRole("button", { name: "Nintendo" }));
    expect(screen.getByRole("button", { name: "Nintendo" })).toHaveAttribute("aria-pressed", "true");
    expect(link()).toHaveAttribute("href", "/surpresa?plataforma=nintendo");
  });

  it("sem jogos salvos ou vistos não oferece o gosto", () => {
    render(<SurprisePicker />);
    expect(screen.queryByRole("checkbox", { name: /Com base no meu gosto/ })).not.toBeInTheDocument();
  });

  it("com o gosto ligado, manda os jogos salvos e vistos (sem repetir)", () => {
    saveToList(game("hades"), "zerei");
    recordView(game("celeste"));
    recordView(game("hades"));
    render(<SurprisePicker />);
    const box = screen.getByRole("checkbox", { name: /Com base no meu gosto/ });
    expect(box).not.toBeChecked();
    fireEvent.click(box);
    fireEvent.click(screen.getByRole("button", { name: "PC" }));
    const href = new URL(link().getAttribute("href")!, "http://x");
    expect(href.pathname).toBe("/surpresa");
    expect(href.searchParams.get("plataforma")).toBe("pc");
    expect(href.searchParams.get("gosto")).toBe("hades,celeste");
  });
});
