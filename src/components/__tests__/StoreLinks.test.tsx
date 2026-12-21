import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StoreLinks } from "../StoreLinks";

describe("StoreLinks", () => {
  it("lojas e links oficiais abrem em nova aba, com nome acessível", () => {
    render(
      <StoreLinks
        stores={[{ store: "steam", label: "Steam", url: "https://store.steampowered.com/app/1245620" }]}
        officialLinks={[
          { kind: "site", label: "Site oficial", url: "https://en.bandainamcoent.eu/elden-ring" },
          { kind: "discord", label: "Discord", url: "https://discord.gg/eldenring" },
        ]}
      />,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Onde comprar" })).toBeInTheDocument();
    const steam = screen.getByRole("link", { name: "Steam (abre em nova aba)" });
    expect(steam).toHaveAttribute("href", "https://store.steampowered.com/app/1245620");
    expect(steam).toHaveAttribute("target", "_blank");
    expect(steam).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByRole("link", { name: "Site oficial (abre em nova aba)" })).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("link", { name: "Discord (abre em nova aba)" })).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("sem lojas nem links, não renderiza nada", () => {
    const { container } = render(<StoreLinks stores={[]} officialLinks={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
