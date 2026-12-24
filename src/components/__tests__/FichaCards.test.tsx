import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FichaCards } from "../FichaCards";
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

  it("tempo para zerar com as três colunas e a quantidade de jogadores", () => {
    render(<FichaCards portuguese={PT_BR} classInd={null} timeToBeat={TTB} gameModes={[]} />);
    const t = within(section("Tempo para zerar"));
    expect(t.getByText("História principal").parentElement).toHaveTextContent("44 h");
    expect(t.getByText("História + extras").parentElement).toHaveTextContent("115 h");
    expect(t.getByText("100%").parentElement).toHaveTextContent("173 h");
    expect(t.getByText("Com base em 29 jogadores")).toBeInTheDocument();
  });

  it("tempos enormes viram ∞ com a explicação", () => {
    const h = 3600;
    render(<FichaCards portuguese={PT_BR} classInd={null} timeToBeat={{ hastily: 34005 * h, normally: 25017 * h, completely: 33338 * h, count: 15 }} gameModes={[]} />);
    const t = within(section("Tempo para zerar"));
    const dd = t.getByText("História principal").parentElement!.querySelector("dd")!;
    expect(dd).toHaveTextContent("∞");
    expect(dd).toHaveAccessibleName("Mais de 400 horas");
    expect(t.getByText(/∞ = mais de 400 horas/)).toBeInTheDocument();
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

  it("com 1 jogador usa o singular", () => {
    render(<FichaCards portuguese={PT_BR} classInd={null} timeToBeat={{ ...TTB, count: 1 }} gameModes={[]} />);
    expect(screen.getByText("Com base em 1 jogador")).toBeInTheDocument();
  });

  it("cartão 'Jogar com amigos' só quando há modo para jogar junto", () => {
    const friends = { onlineCoop: true, onlineCoopMax: 4, couch: false, couchMax: null, splitscreen: false, onlineMax: null, campaignCoop: false, dropIn: false };
    const { rerender } = render(<FichaCards portuguese={{ kind: "none" }} classInd={null} timeToBeat={null} gameModes={[]} friends={friends} />);
    expect(within(section("Jogar com amigos")).getByText("Cooperativo online até 4 jogadores")).toBeInTheDocument();
    rerender(<FichaCards portuguese={{ kind: "none" }} classInd={null} timeToBeat={null} gameModes={[]} friends={null} />);
    expect(screen.queryByText("Jogar com amigos")).not.toBeInTheDocument();
  });
});
