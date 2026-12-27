import { act, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

import { myPlatformsStore } from "@/lib/browser/plataformas";
import { ConsolesCookieSync } from "../ConsolesCookieSync";

const cookie = () => document.cookie.split("; ").find((c) => c.startsWith("gamesite-consoles="))?.split("=")[1];

beforeEach(() => {
  refresh.mockClear();
  document.cookie = "gamesite-consoles=; max-age=0; path=/";
  localStorage.clear();
});

describe("ConsolesCookieSync", () => {
  it("copia os consoles para o cookie e recarrega a página já filtrada", () => {
    myPlatformsStore.set(["nintendo", "pc"]);
    render(<ConsolesCookieSync />);
    expect(cookie()).toBe("pc.nintendo");
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("cookie igual aos consoles: não recarrega", () => {
    document.cookie = "gamesite-consoles=pc; path=/";
    myPlatformsStore.set(["pc"]);
    render(<ConsolesCookieSync />);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("mudar os consoles depois também atualiza", () => {
    myPlatformsStore.set(["pc"]);
    render(<ConsolesCookieSync />);
    act(() => myPlatformsStore.set(["pc", "xbox"]));
    expect(cookie()).toBe("pc.xbox");
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it("sem consoles: apaga o cookie", () => {
    document.cookie = "gamesite-consoles=pc; path=/";
    myPlatformsStore.set([]);
    render(<ConsolesCookieSync />);
    expect(cookie()).toBeUndefined();
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});
