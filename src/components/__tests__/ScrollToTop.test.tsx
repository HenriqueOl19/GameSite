import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

let pathname = "/";
let search = "";
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useSearchParams: () => new URLSearchParams(search),
}));

import { ScrollToTop } from "../ScrollToTop";

const scrollTo = vi.fn();

beforeEach(() => {
  pathname = "/";
  search = "";
  scrollTo.mockReset();
  window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
  window.history.replaceState(null, "", "/");
});

describe("ScrollToTop", () => {
  it("não rola na primeira carga (o navegador cuida dela)", () => {
    render(<ScrollToTop />);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("rola para o topo ao trocar de página, na hora", () => {
    const { rerender } = render(<ScrollToTop />);
    pathname = "/jogo/hades";
    rerender(<ScrollToTop />);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: "instant" });
  });

  it("também rola quando só os parâmetros mudam (filtros, página seguinte)", () => {
    pathname = "/busca";
    const { rerender } = render(<ScrollToTop />);
    search = "plataforma=pc";
    rerender(<ScrollToTop />);
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });

  it("link com # para uma seção não é levado ao topo", () => {
    const { rerender } = render(<ScrollToTop />);
    window.history.replaceState(null, "", "/jogo/hades#onde-comprar");
    pathname = "/jogo/hades";
    rerender(<ScrollToTop />);
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
