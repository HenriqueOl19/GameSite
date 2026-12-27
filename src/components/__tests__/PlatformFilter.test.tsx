import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PlatformFilter } from "../PlatformFilter";

const nav = () => screen.getByRole("navigation", { name: "Filtrar por plataforma" });
const names = () => within(nav()).getAllByRole("link").map((a) => a.textContent);

describe("PlatformFilter", () => {
  it("sem consoles escolhidos: Todas e as 5 plataformas, com a escolhida na URL", () => {
    render(<PlatformFilter basePath="/em-alta" active="xbox" mine={[]} extraQuery="ordem=nota" />);
    expect(names()).toEqual(["Todas", "PC", "PlayStation", "Xbox", "Nintendo", "Celular"]);
    expect(screen.getByRole("link", { name: "Xbox" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "PC" })).toHaveAttribute("href", "/em-alta?plataforma=pc&ordem=nota");
    expect(screen.getByRole("link", { name: "Todas" })).toHaveAttribute("href", "/em-alta?ordem=nota");
  });

  it("com consoles: 'Meus consoles' primeiro (o padrão da página) e 'Todas' leva a ver tudo", () => {
    render(<PlatformFilter basePath="/em-alta" active="meus" mine={["playstation", "nintendo"]} />);
    expect(names()).toEqual(["Meus consoles", "Todas", "PlayStation (seu console)", "Nintendo (seu console)", "PC", "Xbox", "Celular"]);
    expect(screen.getByRole("link", { name: "Meus consoles" })).toHaveAttribute("href", "/em-alta");
    expect(screen.getByRole("link", { name: "Meus consoles" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Todas" })).toHaveAttribute("href", "/em-alta?plataforma=todas");
  });

  it("vendo todas, com consoles escolhidos", () => {
    render(<PlatformFilter basePath="/em-alta" active="todas" mine={["pc"]} />);
    expect(screen.getByRole("link", { name: "Todas" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Meus consoles" })).not.toHaveAttribute("aria-current");
  });
});
