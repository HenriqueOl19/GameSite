import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import { LoginErrorToast } from "../LoginErrorToast";
import { setLoginError, clearLoginError, getLoginError } from "@/lib/browser/loginErro";

beforeEach(() => clearLoginError());
afterEach(() => vi.useRealTimers());

describe("LoginErrorToast", () => {
  it("não mostra nada sem erro", () => {
    render(<LoginErrorToast />);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("mostra o erro como alerta e fecha no botão", () => {
    render(<LoginErrorToast />);
    act(() => setLoginError("Muitas tentativas"));
    expect(screen.getByRole("alert").textContent).toContain("Muitas tentativas");
    fireEvent.click(screen.getByRole("button", { name: "Fechar aviso" }));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(getLoginError()).toBeNull();
  });

  it("some sozinho depois de 8 segundos", () => {
    vi.useFakeTimers();
    render(<LoginErrorToast />);
    act(() => setLoginError("Falhou"));
    act(() => vi.advanceTimersByTime(8000));
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
