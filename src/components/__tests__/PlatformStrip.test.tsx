import { act, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { myPlatformsStore } from "@/lib/browser/plataformas";
import { PlatformStrip } from "../PlatformStrip";
import type { PlatformAvailability } from "@/lib/catalog/types";

const ELDEN: PlatformAvailability[] = [
  { family: "pc", available: true, versions: ["Windows"] },
  { family: "playstation", available: true, versions: ["PS4", "PS5"] },
  { family: "xbox", available: true, versions: ["Series X|S", "XONE"] },
  { family: "nintendo", available: true, versions: ["Switch 2"] },
  { family: "mobile", available: false, versions: [] },
];

const NONE: PlatformAvailability[] = ELDEN.map((p) => ({ ...p, available: false, versions: [] }));

afterEach(() => act(() => myPlatformsStore.set([])));

describe("PlatformStrip com os meus consoles", () => {
  it("destaca o console que a pessoa tem e diz as versões", () => {
    act(() => myPlatformsStore.set(["playstation"]));
    render(<PlatformStrip platforms={ELDEN} otherPlatforms={[]} />);
    expect(screen.getByText("Tem no seu PlayStation: PS4, PS5")).toBeInTheDocument();
    const ps = screen.getByText("PlayStation: disponível em PS4, PS5").closest("li")!;
    expect(ps).toHaveAttribute("data-mine", "true");
    expect(within(ps).getByText("Você tem")).toBeInTheDocument();
  });

  it("avisa quando o jogo não sai em nenhum dos consoles da pessoa", () => {
    act(() => myPlatformsStore.set(["mobile", "nintendo"]));
    render(<PlatformStrip platforms={ELDEN.map((p) => (p.family === "nintendo" ? { ...p, available: false, versions: [] } : p))} otherPlatforms={[]} />);
    expect(screen.getByText("Não sai nos seus consoles (Nintendo, Celular)")).toBeInTheDocument();
  });

  it("sem consoles marcados: sem destaque nem aviso", () => {
    render(<PlatformStrip platforms={ELDEN} otherPlatforms={[]} />);
    expect(screen.queryByText(/Tem no seu|Não sai nos seus/)).toBeNull();
  });
});

describe("PlatformStrip", () => {
  it("mostra as 5 famílias, com as versões das disponíveis", () => {
    render(<PlatformStrip platforms={ELDEN} otherPlatforms={[]} />);
    const list = screen.getByRole("list", { name: "Plataformas" });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(5);
    expect(within(list).getByText("PlayStation: disponível em PS4, PS5")).toBeInTheDocument();
    expect(within(list).getByText("PS4 · PS5")).toBeInTheDocument();
    expect(items[1]).toHaveAttribute("data-available", "true");
  });

  it("família indisponível fica apagada e é anunciada como não disponível", () => {
    render(<PlatformStrip platforms={ELDEN} otherPlatforms={[]} />);
    const mobile = screen.getByText("Celular: não disponível").closest("li");
    expect(mobile).toHaveAttribute("data-available", "false");
  });

  it("mostra a linha Também em", () => {
    render(<PlatformStrip platforms={ELDEN} otherPlatforms={["Google Stadia"]} />);
    expect(screen.getByText("Também em: Google Stadia")).toBeInTheDocument();
  });

  it("jogo só de plataformas antigas mostra só Também em, sem os 5 ícones", () => {
    render(<PlatformStrip platforms={NONE} otherPlatforms={["Sega Mega Drive/Genesis"]} />);
    expect(screen.queryByRole("listitem")).toBeNull();
    expect(screen.getByText("Também em: Sega Mega Drive/Genesis")).toBeInTheDocument();
  });

  it("sem nenhuma plataforma não renderiza nada", () => {
    const { container } = render(<PlatformStrip platforms={NONE} otherPlatforms={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("família indisponível continua legível (só o ícone fica bem apagado)", () => {
    render(<PlatformStrip platforms={ELDEN} otherPlatforms={[]} />);
    const mobile = screen.getByText("Celular: não disponível").closest("li")!;
    expect(mobile.className).not.toMatch(/opacity-35/);
    expect(mobile.querySelector("svg")).toHaveClass("opacity-40");
  });
});
