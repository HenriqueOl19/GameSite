import { describe, it, expect, vi, beforeEach } from "vitest";

const social = vi.hoisted(() => vi.fn());
vi.mock("better-auth/client", () => ({ createAuthClient: () => ({ signIn: { social } }) }));

import { signInWith } from "../authClient";
import { getLoginError, clearLoginError } from "../loginErro";

beforeEach(() => {
  social.mockReset();
  clearLoginError();
});

describe("signInWith", () => {
  it("não mostra erro quando o login começa", async () => {
    social.mockResolvedValue({ data: { url: "https://accounts.google.com" }, error: null });
    await signInWith("google");
    expect(getLoginError()).toBeNull();
  });

  it("avisa para esperar quando há tentativas demais (429)", async () => {
    social.mockResolvedValue({ data: null, error: { status: 429, statusText: "Too Many Requests" } });
    await signInWith("google");
    expect(getLoginError()).toBe("Muitas tentativas de entrar. Espere alguns segundos e tente de novo.");
  });

  it("mostra erro genérico em outras falhas do servidor", async () => {
    social.mockResolvedValue({ data: null, error: { status: 500, statusText: "Error" } });
    await signInWith("google");
    expect(getLoginError()).toBe("Não foi possível entrar agora. Tente de novo em instantes.");
  });

  it("mostra erro genérico quando a rede falha", async () => {
    social.mockRejectedValue(new TypeError("Failed to fetch"));
    await signInWith("google");
    expect(getLoginError()).toBe("Não foi possível entrar agora. Tente de novo em instantes.");
  });

  it("limpa o erro anterior ao tentar de novo", async () => {
    social.mockResolvedValueOnce({ data: null, error: { status: 429 } });
    await signInWith("google");
    social.mockResolvedValueOnce({ data: { url: "x" }, error: null });
    await signInWith("google");
    expect(getLoginError()).toBeNull();
  });
});
