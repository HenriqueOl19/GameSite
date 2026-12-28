import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Page, { metadata } from "../page";
import { FRANQUIAS } from "@/lib/catalog/franquias";

describe("/franquias", () => {
  it("lista as franquias famosas em ordem alfabética, com link para cada uma", () => {
    render(<Page />);
    expect(screen.getByRole("heading", { level: 1, name: "Franquias" })).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "Franquias" });
    const links = within(list).getAllByRole("link");
    expect(links).toHaveLength(FRANQUIAS.length);
    const names = links.map((l) => l.textContent!);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "pt-BR")));
    expect(screen.getByRole("link", { name: "The Legend of Zelda" })).toHaveAttribute("href", "/franquia/the-legend-of-zelda");
    expect(metadata.alternates?.canonical).toBe("/franquias");
  });

  it("slugs válidos e sem repetição", () => {
    const slugs = FRANQUIAS.map((f) => f.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });
});
