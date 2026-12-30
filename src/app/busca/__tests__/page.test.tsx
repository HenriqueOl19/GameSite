import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const explorarJogos = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({ explorarJogos: (f: unknown) => explorarJogos(f) }));

const getMyConsoles = vi.fn();
vi.mock("@/lib/plataformas/consolesServidor", () => ({ getMyConsoles: () => getMyConsoles() }));

const interpretarPedido = vi.fn();
let iaOn = true;
vi.mock("@/lib/ia/buscaNatural", () => ({
  PEDIDO_MAX: 200,
  iaDisponivel: () => iaOn,
  cleanPedido: (v: string | undefined) => (v ?? "").trim(),
  interpretarPedido: (p: string, ip: string) => interpretarPedido(p, ip),
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "7.7.7.7, 10.0.0.1" }) }));

import Page from "../page";

const renderPage = async (searchParams: Record<string, string>) =>
  render(await Page({ searchParams: Promise.resolve(searchParams) }));

const game = (id: number, name: string) => ({ id, slug: `j${id}`, name, coverUrl: null, year: 2020, rating: 90, genres: [], platformFamilies: [] });

beforeEach(() => {
  explorarJogos.mockReset().mockResolvedValue({ games: [game(1, "Hades")], hasMore: false });
  getMyConsoles.mockReset().mockResolvedValue([]);
});

describe("página de busca com filtros", () => {
  it("sem parâmetros: título, formulário e resultados", async () => {
    await renderPage({});
    expect(screen.getByRole("heading", { level: 1, name: "Buscar jogos" })).toBeInTheDocument();
    expect(screen.getByRole("search", { name: "Filtros da busca" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Hades/ })).toHaveAttribute("href", "/jogo/j1");
    expect(explorarJogos).toHaveBeenCalledWith(expect.objectContaining({ q: "", sort: "populares", page: 1 }));
  });

  it("com texto: título com o termo, estilos encontrados e ordem por relevância", async () => {
    await renderPage({ q: "souls" });
    expect(screen.getByRole("heading", { level: 1, name: "Resultados para “souls”" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Soulslike" })).toHaveAttribute("href", "/estilo/soulslike");
    expect(screen.getByRole("combobox", { name: "Ordenar" })).toBeDisabled();
    expect(screen.getByText("Com texto, a ordem é por relevância")).toBeInTheDocument();
  });

  it("o formulário vem preenchido com os filtros da URL", async () => {
    await renderPage({ q: "zelda", plataforma: "nintendo", estilo: "rpg", de: "2020", ate: "2024", nota: "80", pt: "1", classificacao: "12" });
    expect(screen.getByRole("searchbox", { name: "Nome do jogo" })).toHaveValue("zelda");
    expect(screen.getByRole("combobox", { name: "Plataforma" })).toHaveValue("nintendo");
    expect(screen.getByRole("combobox", { name: "Estilo" })).toHaveValue("rpg");
    expect(screen.getByRole("spinbutton", { name: "Ano de" })).toHaveValue(2020);
    expect(screen.getByRole("spinbutton", { name: "Ano até" })).toHaveValue(2024);
    expect(screen.getByRole("combobox", { name: "Nota mínima" })).toHaveValue("80");
    expect(screen.getByRole("checkbox", { name: "Com português (interface, legenda ou áudio)" })).toBeChecked();
    expect(screen.getByRole("combobox", { name: "Classificação até" })).toHaveValue("12");
  });

  it("filtros ativos viram etiquetas removíveis e há 'Limpar filtros'", async () => {
    await renderPage({ plataforma: "nintendo", nota: "80", pt: "1" });
    expect(screen.getByRole("link", { name: "Remover filtro: Nintendo" })).toHaveAttribute("href", "/busca?nota=80&pt=1");
    expect(screen.getByRole("link", { name: "Remover filtro: Nota 80+" })).toHaveAttribute("href", "/busca?plataforma=nintendo&pt=1");
    expect(screen.getByRole("link", { name: "Limpar filtros" })).toHaveAttribute("href", "/busca");
  });

  it("filtros 'Com amigos' e 'Game Pass' no formulário e nas etiquetas", async () => {
    await renderPage({ amigos: "sofa", gp: "1" });
    expect(screen.getByRole("combobox", { name: "Com amigos" })).toHaveValue("sofa");
    expect(screen.getByRole("checkbox", { name: "Incluso no Game Pass" })).toBeChecked();
    expect(screen.getByRole("link", { name: "Remover filtro: No mesmo sofá" })).toHaveAttribute("href", "/busca?gp=1");
    expect(screen.getByRole("link", { name: "Remover filtro: Game Pass" })).toHaveAttribute("href", "/busca?amigos=sofa");
  });

  it("Carregar mais leva à próxima página com os mesmos filtros", async () => {
    explorarJogos.mockResolvedValue({ games: [game(1, "Hades")], hasMore: true });
    await renderPage({ plataforma: "pc" });
    expect(screen.getByRole("link", { name: "Carregar mais" })).toHaveAttribute("href", "/busca?plataforma=pc&pagina=2");
  });

  it("falha do IGDB mostra aviso e mantém o formulário", async () => {
    explorarJogos.mockRejectedValue(new Error("fora do ar"));
    await renderPage({ plataforma: "pc" });
    expect(screen.getByText("Não foi possível carregar os jogos agora.")).toBeInTheDocument();
    expect(screen.getByRole("search", { name: "Filtros da busca" })).toBeInTheDocument();
  });

  it("sem resultados avisa", async () => {
    explorarJogos.mockResolvedValue({ games: [], hasMore: false });
    await renderPage({ nota: "90" });
    expect(screen.getByText("Nenhum jogo encontrado com esses filtros.")).toBeInTheDocument();
  });

  it("com texto, a ordem escolhida segue no formulário mesmo com o seletor desativado", async () => {
    const { container } = await renderPage({ q: "zelda", ordem: "nota" });
    expect(container.querySelector('input[type="hidden"][name="ordem"]')).toHaveValue("nota");
  });

  it("'Me surpreenda' leva os filtros atuais para o sorteio", async () => {
    await renderPage({ plataforma: "pc", nota: "80" });
    expect(screen.getByRole("link", { name: "Me surpreenda" })).toHaveAttribute("href", "/surpresa?plataforma=pc&nota=80");
  });

  it("sorteio sem resultado mostra o aviso", async () => {
    await renderPage({ plataforma: "pc", surpresa: "vazio" });
    expect(screen.getByRole("status")).toHaveTextContent("Nenhum jogo para sortear com esses filtros.");
  });

  it("com consoles salvos, busca só neles e a etiqueta 'Seus consoles' leva a todas", async () => {
    getMyConsoles.mockResolvedValue(["playstation", "nintendo"]);
    await renderPage({ nota: "80" });
    expect(explorarJogos).toHaveBeenCalledWith(expect.objectContaining({ mine: ["playstation", "nintendo"], allPlatforms: false }));
    expect(screen.getByRole("link", { name: "Remover filtro: Seus consoles" })).toHaveAttribute("href", "/busca?plataforma=todas&nota=80");
    const select = screen.getByRole("combobox", { name: "Plataforma" });
    expect(select).toHaveValue("");
    expect(screen.getByRole("option", { name: "Meus consoles" })).toHaveValue("");
    expect(screen.getByRole("option", { name: "Todas" })).toHaveValue("todas");
    expect(screen.getByRole("link", { name: "Limpar filtros" })).toHaveAttribute("href", "/busca?plataforma=todas");
  });

  it("com 'todas', mostra todas as plataformas e sem a etiqueta dos consoles", async () => {
    getMyConsoles.mockResolvedValue(["playstation"]);
    await renderPage({ plataforma: "todas" });
    expect(explorarJogos).toHaveBeenCalledWith(expect.objectContaining({ allPlatforms: true }));
    expect(screen.queryByRole("link", { name: "Remover filtro: Seus consoles" })).toBeNull();
    expect(screen.getByRole("combobox", { name: "Plataforma" })).toHaveValue("todas");
  });

  it("sem consoles salvos, o seletor só tem 'Todas' vazio", async () => {
    await renderPage({});
    expect(screen.queryByRole("option", { name: "Meus consoles" })).toBeNull();
    expect(screen.getByRole("option", { name: "Todas" })).toHaveValue("");
  });
});

describe("busca com IA (pedido em linguagem natural)", () => {
  beforeEach(() => {
    interpretarPedido.mockReset();
    iaOn = true;
  });

  it("sem a chave da IA configurada, o campo não aparece", async () => {
    iaOn = false;
    await renderPage({});
    expect(screen.queryByRole("search", { name: "Busca com IA" })).toBeNull();
  });

  it("a página tem o campo para pedir à IA, com exemplos e o aviso de para onde vai o texto", async () => {
    await renderPage({});
    const form = screen.getByRole("search", { name: "Busca com IA" });
    expect(form).toHaveAttribute("action", "/busca");
    expect(screen.getByRole("textbox", { name: "Descreva o jogo que você procura" })).toHaveAttribute("name", "pedido");
    expect(screen.getByRole("link", { name: "jogo curto e cooperativo pra jogar no Switch" })).toHaveAttribute(
      "href",
      "/busca?pedido=jogo+curto+e+cooperativo+pra+jogar+no+Switch",
    );
    expect(screen.getByText(/vai para a IA do Google \(Gemini\)/)).toBeInTheDocument();
    expect(interpretarPedido).not.toHaveBeenCalled();
  });

  it("com pedido, aplica os filtros que a IA entendeu e mostra o que ela entendeu", async () => {
    interpretarPedido.mockResolvedValue({ ok: true, entendi: "Jogos cooperativos e curtos no Nintendo.", params: "plataforma=nintendo&amigos=sofa&duracao=10" });
    await renderPage({ pedido: "jogo curto coop no switch" });
    expect(interpretarPedido).toHaveBeenCalledWith("jogo curto coop no switch", "7.7.7.7");
    expect(screen.getByRole("heading", { level: 1, name: "Busca com IA" })).toBeInTheDocument();
    expect(screen.getByText("“jogo curto coop no switch”")).toBeInTheDocument();
    expect(screen.getByText("Jogos cooperativos e curtos no Nintendo.")).toBeInTheDocument();
    expect(explorarJogos).toHaveBeenCalledWith(expect.objectContaining({ q: "", platform: "nintendo", friends: "sofa", maxHours: 10 }));
    expect(screen.getByRole("link", { name: "Remover filtro: Nintendo" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Descreva o jogo que você procura" })).toHaveValue("jogo curto coop no switch");
  });

  it("se a IA não estiver disponível, avisa e faz a busca normal pelo texto", async () => {
    interpretarPedido.mockResolvedValue({ ok: false, motivo: "indisponivel" });
    await renderPage({ pedido: "hades" });
    expect(screen.getByRole("status")).toHaveTextContent("A busca com IA não respondeu agora. Mostrando a busca normal pelo texto.");
    expect(explorarJogos).toHaveBeenCalledWith(expect.objectContaining({ q: "hades" }));
  });

  it("muitos pedidos seguidos: pede para esperar um pouco", async () => {
    interpretarPedido.mockResolvedValue({ ok: false, motivo: "limite" });
    await renderPage({ pedido: "jogo de terror" });
    expect(screen.getByRole("status")).toHaveTextContent("Muitos pedidos seguidos. Espere um minuto e tente de novo.");
  });
});
