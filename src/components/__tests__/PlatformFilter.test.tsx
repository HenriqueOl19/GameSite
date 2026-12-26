import { act, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { myPlatformsStore } from "@/lib/browser/plataformas";
import { PlatformFilter } from "../PlatformFilter";

afterEach(() => act(() => myPlatformsStore.set([])));

const names = () => within(screen.getByRole("navigation", { name: "Filtrar por plataforma" })).getAllByRole("link").map((a) => a.textContent);

describe("PlatformFilter", () => {
  it("Todas e as 5 plataformas, com a escolhida na URL", () => {
    render(<PlatformFilter basePath="/em-alta" active="xbox" extraQuery="ordem=nota" />);
    expect(names()).toEqual(["Todas", "PC", "PlayStation", "Xbox", "Nintendo", "Celular"]);
    expect(screen.getByRole("link", { name: "Xbox" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "PC" })).toHaveAttribute("href", "/em-alta?plataforma=pc&ordem=nota");
  });

  it("os consoles da pessoa vêm logo depois de Todas, marcados", () => {
    act(() => myPlatformsStore.set(["playstation"]));
    render(<PlatformFilter basePath="/em-alta" active={null} />);
    expect(names()[1]).toBe("PlayStation (seu console)");
    expect(names().slice(2)).toEqual(["PC", "Xbox", "Nintendo", "Celular"]);
  });
});
