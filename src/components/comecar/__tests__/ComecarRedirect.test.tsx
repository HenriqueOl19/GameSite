import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }), usePathname: () => "/match" }));

import { contaStore } from "@/lib/browser/conta";
import { gostoStore } from "@/lib/browser/gosto";
import { EMPTY_GOSTO } from "@/lib/perfil/gosto";
import { ComecarRedirect } from "../ComecarRedirect";

const ua = navigator.userAgent;
const setUa = (v: string) => Object.defineProperty(navigator, "userAgent", { value: v, configurable: true });

beforeEach(() => {
  replace.mockClear();
  localStorage.clear();
  contaStore.set({ status: "user", providers: ["google"], user: { name: "Ana", email: "a@x.com", image: null } });
  setUa("Mozilla/5.0 (Windows NT 10.0) Chrome/130 Safari/537.36");
});
afterEach(() => setUa(ua));

describe("ComecarRedirect", () => {
  it("sem configuração, leva para /comecar e guarda a volta", () => {
    gostoStore.set(EMPTY_GOSTO);
    render(<ComecarRedirect />);
    expect(replace).toHaveBeenCalledWith("/comecar?voltar=%2Fmatch");
  });

  it("com a configuração feita ou pulada há pouco, não desvia", () => {
    gostoStore.set({ ...EMPTY_GOSTO, feitoEm: Date.now() });
    render(<ComecarRedirect />);
    gostoStore.set({ ...EMPTY_GOSTO, puladoEm: Date.now() });
    render(<ComecarRedirect />);
    expect(replace).not.toHaveBeenCalled();
  });

  it("quem não está conectado não é desviado", () => {
    gostoStore.set(EMPTY_GOSTO);
    contaStore.set({ status: "anon", providers: ["google"] });
    render(<ComecarRedirect />);
    contaStore.set({ status: "loading" });
    render(<ComecarRedirect />);
    expect(replace).not.toHaveBeenCalled();
  });

  it("robôs de busca não são desviados", () => {
    gostoStore.set(EMPTY_GOSTO);
    setUa("Mozilla/5.0 (compatible; Googlebot/2.1)");
    render(<ComecarRedirect />);
    expect(replace).not.toHaveBeenCalled();
  });
});
