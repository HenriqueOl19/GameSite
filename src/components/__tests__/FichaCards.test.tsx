import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ClassIndBadge, FichaCards } from "../FichaCards";
import type { PortugueseSupport, TimeToBeat } from "@/lib/catalog/types";

const PT_BR: PortugueseSupport = { kind: "pt-BR", interface: true, subtitles: true, audio: false };
const TTB: TimeToBeat = { hastily: 156960, normally: 414000, completely: 623880, count: 29 };

function section(name: string) {
  return screen.getByRole("heading", { level: 2, name }).closest("section")!;
}

describe("FichaCards", () => {
  it("português: interface e legendas acesas, áudio apagado", () => {
    render(<FichaCards portuguese={PT_BR} classInd={null} timeToBeat={null} gameModes={[]} />);
    const pt = within(section("Em português"));
    expect(pt.getByText("Interface").closest("[data-on]")).toHaveAttribute("data-on", "true");
    expect(pt.getByText("Legendas").closest("[data-on]")).toHaveAttribute("data-on", "true");
    expect(pt.getByText("Áudio").closest("[data-on]")).toHaveAttribute("data-on", "false");
  });

  it("português: sem português, só de Portugal, e sem informação", () => {
    const { rerender } = render(<FichaCards portuguese={{ kind: "none" }} classInd={null} timeToBeat={null} gameModes={[]} />);
    expect(screen.getByText("Sem português")).toBeInTheDocument();
    rerender(
      <FichaCards
        portuguese={{ kind: "pt-PT", interface: true, subtitles: false, audio: false }}
        classInd={null}
        timeToBeat={null}
        gameModes={[]}
      />,
    );
    expect(screen.getByText("Só em português de Portugal")).toBeInTheDocument();
    rerender(<FichaCards portuguese={{ kind: "unknown" }} classInd={null} timeToBeat={null} gameModes={[]} />);
    expect(screen.getByText("Sem informação de idiomas")).toBeInTheDocument();
    expect(screen.queryByText("Sem português")).toBeNull();
  });

  it("classificação indicativa com selo e texto por extenso", () => {
    const { rerender } = render(<FichaCards portuguese={PT_BR} classInd="16" timeToBeat={null} gameModes={[]} />);
    const ci = within(section("Classificação indicativa"));
    expect(ci.getByText("16", { selector: "[data-rating]" })).toHaveAttribute("data-rating", "16");
    expect(ci.getByText("Não recomendado para menores de 16 anos")).toBeInTheDocument();
    rerender(<FichaCards portuguese={PT_BR} classInd="L" timeToBeat={null} gameModes={[]} />);
    expect(screen.getByText("Livre para todos os públicos")).toBeInTheDocument();
  });

  it("tempo para zerar com as três colunas, sem a quantidade de jogadores", () => {
    render(<FichaCards portuguese={PT_BR} classInd={null} timeToBeat={TTB} gameModes={[]} />);
    const t = within(section("Tempo para zerar"));
    expect(t.getByText("História principal").parentElement).toHaveTextContent("44 h");
    expect(t.getByText("História + extras").parentElement).toHaveTextContent("115 h");
    expect(t.getByText("100%").parentElement).toHaveTextContent("173 h");
    expect(t.queryByText(/Com base em/)).toBeNull();
  });

  it("tempos enormes viram ∞ (o significado fica para leitores de tela)", () => {
    const h = 3600;
    render(<FichaCards portuguese={PT_BR} classInd={null} timeToBeat={{ hastily: 34005 * h, normally: 25017 * h, completely: 33338 * h, count: 15 }} gameModes={[]} />);
    const t = within(section("Tempo para zerar"));
    const dd = t.getByText("História principal").parentElement!.querySelector("dd")!;
    expect(dd).toHaveTextContent("∞");
    expect(dd).toHaveAccessibleName("Mais de 400 horas");
    expect(t.queryByText(/mais de 400 horas:/)).toBeNull();
  });

  it("coluna sem tempo some", () => {
    render(<FichaCards portuguese={PT_BR} classInd={null} timeToBeat={{ ...TTB, completely: null }} gameModes={[]} />);
    expect(screen.queryByText("100%")).toBeNull();
  });

  it("modos de jogo em português", () => {
    render(<FichaCards portuguese={PT_BR} classInd={null} timeToBeat={null} gameModes={[1, 3]} />);
    const m = within(section("Modos de jogo"));
    expect(m.getByText("Um jogador")).toBeInTheDocument();
    expect(m.getByText("Cooperativo")).toBeInTheDocument();
  });

  it("sem dados, só o cartão de português aparece", () => {
    render(<FichaCards portuguese={{ kind: "unknown" }} classInd={null} timeToBeat={null} gameModes={[]} />);
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["Em português"]);
  });

  it("cartão 'Jogar com amigos' só quando há modo para jogar junto", () => {
    const friends = { onlineCoop: true, onlineCoopMax: 4, couch: false, couchMax: null, splitscreen: false, onlineMax: null, campaignCoop: false, dropIn: false };
    const { rerender } = render(<FichaCards portuguese={{ kind: "none" }} classInd={null} timeToBeat={null} gameModes={[]} friends={friends} />);
    expect(within(section("Jogar com amigos")).getByText("Cooperativo online até 4 jogadores")).toBeInTheDocument();
    rerender(<FichaCards portuguese={{ kind: "none" }} classInd={null} timeToBeat={null} gameModes={[]} friends={null} />);
    expect(screen.queryByText("Jogar com amigos")).not.toBeInTheDocument();
  });
});

describe("selo da classificação indicativa", () => {
  // Contraste WCAG (texto grande e em negrito pede pelo menos 3:1).
  const lum = (hex: string) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const rgbToHex = (rgb: string) => "#" + (rgb.match(/\d+/g) ?? []).slice(0, 3).map((n) => Number(n).toString(16).padStart(2, "0")).join("");
  it.each(["L", "10", "12", "14", "16", "18"] as const)("%s tem contraste de pelo menos 3:1", (rating) => {
    const { container } = render(<ClassIndBadge rating={rating} />);
    const el = container.querySelector("span") as HTMLElement;
    const [a, b] = [lum(rgbToHex(el.style.color)), lum(rgbToHex(el.style.backgroundColor))].sort((x, y) => y - x);
    expect((a + 0.05) / (b + 0.05)).toBeGreaterThanOrEqual(3);
  });
});
