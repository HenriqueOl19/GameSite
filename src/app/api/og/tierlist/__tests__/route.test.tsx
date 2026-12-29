import { render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const captured: { el: ReactElement | null; opts: { width: number; height: number; headers?: Record<string, string> } | null } = { el: null, opts: null };
vi.mock("next/og", () => ({
  ImageResponse: class {
    constructor(el: ReactElement, opts: { width: number; height: number }) {
      captured.el = el;
      captured.opts = opts;
    }
  },
}));

import { GET } from "../route";

beforeEach(() => {
  captured.el = null;
  vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 500 })));
});

describe("imagem da tier list", () => {
  it("quadrada, com as 5 fileiras e as capas do IGDB em cada uma", async () => {
    await GET(new Request("https://x/api/og/tierlist?S=co1.co2&C=co3"));
    expect(captured.opts).toMatchObject({ width: 1080, height: 1080 });
    const { container } = render(captured.el!);
    expect(screen.getByText("Minha tier list")).toBeInTheDocument();
    for (const t of ["S", "A", "B", "C", "D"]) expect(screen.getByTestId(`fileira-${t}`)).toBeInTheDocument();
    const covers = (t: string) => [...screen.getByTestId(`fileira-${t}`).querySelectorAll("img")].map((i) => i.getAttribute("src"));
    expect(covers("S")).toEqual([
      "https://images.igdb.com/igdb/image/upload/t_cover_big/co1.jpg",
      "https://images.igdb.com/igdb/image/upload/t_cover_big/co2.jpg",
    ]);
    expect(covers("C")).toHaveLength(1);
    expect(covers("A")).toHaveLength(0);
    expect(container.textContent).toContain("Monte a sua no SavePoint");
    expect(captured.opts?.headers?.["Cache-Control"]).toContain("s-maxage");
  });

  it("ignora o que não é id de capa", async () => {
    await GET(new Request("https://x/api/og/tierlist?S=co1.%3Cimg%3E.https:x"));
    render(captured.el!);
    expect(screen.getByTestId("fileira-S").querySelectorAll("img")).toHaveLength(1);
  });
});
