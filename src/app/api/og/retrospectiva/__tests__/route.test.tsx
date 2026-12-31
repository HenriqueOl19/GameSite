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

const get = (q: string) => GET(new Request(`https://x/api/og/retrospectiva?${q}`));

describe("imagem da retrospectiva (story)", () => {
  it("vertical de story, com ano, zerados, horas, estilo, mês, barras por mês e capas", async () => {
    await get("ano=2026&z=12&h=140&hr=1&e=RPG&m=3&mm=1.0.4.0.0.0.0.0.0.0.0.2&c=co1.co2.co3");
    expect(captured.opts).toMatchObject({ width: 1080, height: 1920 });
    const { container } = render(captured.el!);
    const text = container.textContent ?? "";
    expect(text).toContain("2026");
    expect(screen.getByTestId("zerados").textContent).toContain("12");
    expect(screen.getByTestId("horas").textContent).toContain("~140 h");
    expect(screen.getByTestId("horas").textContent).toContain("horas jogadas");
    expect(screen.getByTestId("estilo").textContent).toContain("RPG");
    expect(screen.getByTestId("mes").textContent).toContain("Março");
    expect(screen.getByTestId("meses").children).toHaveLength(12);
    expect([...screen.getByTestId("capas").querySelectorAll("img")].map((i) => i.getAttribute("src"))).toEqual([
      "https://images.igdb.com/igdb/image/upload/t_cover_big/co1.jpg",
      "https://images.igdb.com/igdb/image/upload/t_cover_big/co2.jpg",
      "https://images.igdb.com/igdb/image/upload/t_cover_big/co3.jpg",
    ]);
    expect(text).toContain("Monte a sua no SavePoint");
    expect(captured.opts?.headers?.["Cache-Control"]).toContain("s-maxage");
  });

  it("1 jogo no singular, horas estimadas, e sem estilo, mês ou capas os blocos somem", async () => {
    await get("ano=2026&z=1&h=0&e=Golpe&mm=0.0.0.0.0.0.0.0.0.0.0.1");
    const { container } = render(captured.el!);
    expect(screen.getByTestId("zerados").textContent).toContain("jogo zerado");
    expect(screen.getByTestId("zerados").textContent).not.toContain("jogos");
    expect(screen.queryByTestId("horas")).toBeNull();
    expect(screen.queryByTestId("estilo")).toBeNull();
    expect(screen.queryByTestId("mes")).toBeNull();
    expect(screen.queryByTestId("capas")).toBeNull();
    expect(container.textContent).not.toContain("Golpe");
  });

  it("horas sem Steam aparecem como estimadas", async () => {
    await get("ano=2026&z=3&h=40");
    render(captured.el!);
    expect(screen.getByTestId("horas").textContent).toContain("horas estimadas");
  });
});
