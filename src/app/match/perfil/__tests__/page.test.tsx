import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Page, { generateMetadata } from "../page";

const props = (sp: Record<string, string>) => ({ searchParams: Promise.resolve(sp) });

describe("/match/perfil (link compartilhado)", () => {
  it("mostra o cartão e convida a descobrir o seu", async () => {
    render(await Page(props({ a: "estrategia", g: "Estratégia:50|RPG:30" })));
    expect(screen.getByRole("heading", { name: "Estrategista" })).toBeInTheDocument();
    expect(screen.getByText("Estratégia")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Descobrir o meu perfil" })).toHaveAttribute("href", "/match");
  });

  it("prévia do link com o cartão em imagem", async () => {
    const meta = await generateMetadata(props({ a: "rpg", g: "RPG:60" }));
    expect(meta.title).toBe("Herói de RPG: meu perfil de jogador no SavePoint");
    expect(meta.openGraph?.images).toEqual(["/api/og/match?a=rpg&g=RPG%3A60"]);
  });

  it("link inválido: só o convite", async () => {
    render(await Page(props({ a: "nada" })));
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
    expect(screen.getByRole("link", { name: "Descobrir o meu perfil" })).toBeInTheDocument();
    expect((await generateMetadata(props({ a: "nada" }))).title).toBe("Match de jogos — SavePoint");
  });
});
