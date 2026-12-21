import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ShareButton } from "../ShareButton";

const nav = navigator as unknown as Record<string, unknown>;

afterEach(() => {
  delete nav.share;
  delete nav.clipboard;
  vi.useRealTimers();
});

describe("ShareButton", () => {
  beforeEach(() => {
    delete nav.share;
  });

  it("usa o compartilhar do sistema quando existe", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    nav.share = share;
    render(<ShareButton title="Elden Ring" />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Compartilhar" })));
    expect(share).toHaveBeenCalledWith({ title: "Elden Ring", url: location.href });
  });

  it("sem compartilhar do sistema, copia o link e avisa por 2000 ms", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<ShareButton title="Elden Ring" />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Compartilhar" })));
    expect(writeText).toHaveBeenCalledWith(location.href);
    expect(screen.getByRole("status")).toHaveTextContent("Link copiado!");
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("cancelar o compartilhamento não mostra nada nem gera erro", async () => {
    nav.share = vi.fn().mockRejectedValue(new DOMException("cancelado", "AbortError"));
    render(<ShareButton title="Elden Ring" />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Compartilhar" })));
    expect(screen.getByRole("status")).toHaveTextContent("");
  });
});
