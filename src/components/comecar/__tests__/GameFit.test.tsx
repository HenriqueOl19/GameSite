import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { gostoStore } from "@/lib/browser/gosto";
import { myPlatformsStore } from "@/lib/browser/plataformas";
import { EMPTY_GOSTO } from "@/lib/perfil/gosto";
import { GameFit } from "../GameFit";

const props = { slug: "hades", styleSlugs: ["rpg"], platformFamilies: ["pc" as const], similarSlugs: [] };

beforeEach(() => {
  act(() => {
    gostoStore.set(EMPTY_GOSTO);
    myPlatformsStore.set([]);
  });
});

describe("GameFit na página do jogo", () => {
  it("mostra o veredito e os motivos", () => {
    act(() => {
      gostoStore.set({ ...EMPTY_GOSTO, gosta: ["rpg"] });
      myPlatformsStore.set(["pc"]);
    });
    render(<GameFit {...props} />);
    const box = screen.getByRole("region", { name: "Combina com você" });
    expect(box).toHaveTextContent("Sai no seu PC");
    expect(box).toHaveTextContent("Estilo que você curte: RPG");
  });

  it("sem perfil nem consoles, não aparece", () => {
    const { container } = render(<GameFit {...props} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("estilo dispensado avisa", () => {
    act(() => gostoStore.set({ ...EMPTY_GOSTO, evita: ["rpg"] }));
    render(<GameFit {...props} />);
    expect(screen.getByRole("region", { name: "Pode não ser para você" })).toHaveTextContent("Estilo que você dispensa: RPG");
  });
});
