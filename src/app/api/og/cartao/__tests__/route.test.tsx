import { render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

// O gerador de imagem vira uma captura do conteúdo, para o teste ler o que estaria na imagem.
const captured: { el: ReactElement | null; opts: { width: number; height: number; headers?: Record<string, string> } | null } = { el: null, opts: null };
vi.mock("next/og", () => ({
  ImageResponse: class {
    constructor(el: ReactElement, opts: { width: number; height: number }) {
      captured.el = el;
      captured.opts = opts;
    }
  },
}));

const getJogoBase = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({ getJogoBase: (slug: string) => getJogoBase(slug) }));

import { GET } from "../route";

const game = (slug: string, name: string) => ({ slug, name, coverUrl: `https://images.igdb.com/igdb/image/upload/t_cover_big/${slug}.jpg` });

beforeEach(() => {
  captured.el = null;
  getJogoBase.mockReset();
  vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 500 })));
});

describe("cartão de jogador", () => {
  it("mostra nível, jogos em andamento (nome vindo do IGDB), números e estilos", async () => {
    getJogoBase.mockImplementation(async (slug: string) => (slug === "hades" ? game("hades", "Hades") : game("celeste", "Celeste")));
    await GET(new Request("https://x/api/og/cartao?j=hades,celeste&z=7&f=4&e=RPG,Plataforma"));
    expect(captured.opts).toMatchObject({ width: 1080, height: 1350 });
    const { container } = render(captured.el!);
    expect(screen.getByText("Nível 3")).toBeInTheDocument();
    expect(screen.getByText("Hades")).toBeInTheDocument();
    expect(screen.getByText("Celeste")).toBeInTheDocument();
    expect(screen.getByTestId("zerados")).toHaveTextContent("7zerados");
    expect(screen.getByTestId("fila")).toHaveTextContent("4na fila");
    expect(screen.getByText("Curte RPG e Plataforma")).toBeInTheDocument();
    const covers = [...container.querySelectorAll("img")].map((i) => i.getAttribute("src"));
    expect(covers).toContain("https://images.igdb.com/igdb/image/upload/t_cover_big/hades.jpg");
  });

  it("jogo que não existe no IGDB some do cartão; sem jogos, convida a começar", async () => {
    getJogoBase.mockResolvedValue(null);
    await GET(new Request("https://x/api/og/cartao?j=nao-existe&z=1"));
    render(captured.el!);
    expect(screen.queryByText("nao-existe")).toBeNull();
    expect(screen.getByText("Escolhendo o próximo jogo")).toBeInTheDocument();
    expect(screen.getByTestId("zerados")).toHaveTextContent("1zerado");
  });

  it("nome longo é encurtado com reticências para caber embaixo da capa", async () => {
    getJogoBase.mockImplementation(async (slug: string) => game(slug, slug === "z" ? "The Legend of Zelda: Tears of the Kingdom" : "Hades"));
    await GET(new Request("https://x/api/og/cartao?j=a,b,z"));
    render(captured.el!);
    expect(screen.getByText("The Legend of Zelda: Tear…")).toBeInTheDocument();
  });

  it("mostra quanto falta para o próximo nível, com um bloco por zerado", async () => {
    getJogoBase.mockResolvedValue(null);
    await GET(new Request("https://x/api/og/cartao?z=14"));
    render(captured.el!);
    expect(screen.getByText("Nível 5")).toBeInTheDocument();
    expect(screen.getByText("Falta 1 zerado para o nível 6")).toBeInTheDocument();
    const blocks = screen.getByTestId("progresso").children;
    expect(blocks).toHaveLength(3);
    expect([...blocks].filter((b) => b.getAttribute("data-cheio") === "sim")).toHaveLength(2);
  });

  it("no plural, faltam zerados", async () => {
    getJogoBase.mockResolvedValue(null);
    await GET(new Request("https://x/api/og/cartao?z=0"));
    render(captured.el!);
    expect(screen.getByText("Faltam 3 zerados para o nível 2")).toBeInTheDocument();
  });

  it("mostra o favorito, o último zerado, onde joga e a meta do ano", async () => {
    getJogoBase.mockImplementation(async (slug: string) => (slug === "hades" ? game("hades", "Hades") : game("celeste", "Celeste")));
    await GET(new Request("https://x/api/og/cartao?z=7&s=hades&u=celeste&p=pc,playstation&m=2-12"));
    render(captured.el!);
    expect(screen.getByTestId("favorito")).toHaveTextContent("FavoritoHades");
    expect(screen.getByTestId("ultimo")).toHaveTextContent("Último zeradoCeleste");
    expect(screen.getByText("Joga no PC e PlayStation")).toBeInTheDocument();
    expect(screen.getByTestId("meta")).toHaveTextContent("Meta do ano: 2 de 12");
  });

  it("sem esses dados, as partes novas não aparecem", async () => {
    getJogoBase.mockResolvedValue(null);
    await GET(new Request("https://x/api/og/cartao?z=7&s=sumiu"));
    render(captured.el!);
    expect(screen.queryByTestId("favorito")).toBeNull();
    expect(screen.queryByTestId("ultimo")).toBeNull();
    expect(screen.queryByTestId("meta")).toBeNull();
    expect(screen.queryByText(/^Joga no/)).toBeNull();
  });

  it("se o IGDB falhar, o cartão sai mesmo assim", async () => {
    getJogoBase.mockRejectedValue(new Error("IGDB"));
    await GET(new Request("https://x/api/og/cartao?j=hades&z=0"));
    render(captured.el!);
    expect(screen.getByText("Nível 1")).toBeInTheDocument();
  });

  it("fica em cache na CDN (o link já carrega todo o conteúdo)", async () => {
    getJogoBase.mockResolvedValue(null);
    await GET(new Request("https://x/api/og/cartao?z=0"));
    expect(captured.opts?.headers?.["Cache-Control"]).toContain("s-maxage");
  });
});
