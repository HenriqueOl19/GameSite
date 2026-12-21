import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { traduzirResumo } = vi.hoisted(() => ({ traduzirResumo: vi.fn() }));
vi.mock("@/lib/translate/deepl", () => ({ traduzirResumo }));

import { GameSummaryText } from "../GameSummaryText";

describe("GameSummaryText", () => {
  beforeEach(() => {
    traduzirResumo.mockReset();
  });

  it("mostra o resumo traduzido com o crédito do DeepL", async () => {
    traduzirResumo.mockResolvedValue({ text: "Levante-se, Maculado.", translated: true });
    render(await GameSummaryText({ text: "Rise, Tarnished." }));
    expect(traduzirResumo).toHaveBeenCalledWith("Rise, Tarnished.");
    expect(screen.getByText("Levante-se, Maculado.")).toBeInTheDocument();
    expect(screen.getByText("Traduzido automaticamente pelo DeepL")).toBeInTheDocument();
  });

  it("sem tradução mostra o original com o aviso", async () => {
    traduzirResumo.mockResolvedValue({ text: "Rise, Tarnished.", translated: false });
    render(await GameSummaryText({ text: "Rise, Tarnished." }));
    expect(screen.getByText("Rise, Tarnished.")).toBeInTheDocument();
    expect(screen.getByText("Resumo original em inglês")).toBeInTheDocument();
    expect(screen.queryByText(/DeepL/)).toBeNull();
  });
});
