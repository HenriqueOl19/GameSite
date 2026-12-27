import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace: push, refresh: vi.fn() }) }));

import { contaStore } from "@/lib/browser/conta";
import { gostoStore } from "@/lib/browser/gosto";
import { myPlatformsStore, platformPromptStore } from "@/lib/browser/plataformas";
import { EMPTY_GOSTO } from "@/lib/perfil/gosto";
import { Comecar } from "../Comecar";

const famous = [
  { id: 1, slug: "zelda", name: "Zelda", coverUrl: "https://images.igdb.com/z.jpg" },
  { id: 2, slug: "mario", name: "Mario", coverUrl: null },
];
const fetchMock = vi.fn();

beforeEach(() => {
  push.mockClear();
  localStorage.clear();
  contaStore.set({ status: "user", providers: ["google"], user: { name: "Ana", email: "a@x.com", image: null } });
  myPlatformsStore.set([]);
  gostoStore.set(EMPTY_GOSTO);
  platformPromptStore.set(false);
  fetchMock.mockReset().mockImplementation(async (url: string) => {
    if (url.startsWith("/api/comecar/jogos")) return new Response(JSON.stringify({ games: famous }));
    if (url.startsWith("/api/busca")) return new Response(JSON.stringify({ games: [{ id: 3, slug: "hades", name: "Hades", coverUrl: null, year: 2020 }], styles: [] }));
    return new Response("{}");
  });
  vi.stubGlobal("fetch", fetchMock);
});

const next = () => fireEvent.click(screen.getByRole("button", { name: "Continuar" }));

describe("Comecar: configuração do jogador", () => {
  it("passo 1: consoles; continuar leva aos estilos e voltar retorna", () => {
    render(<Comecar voltar="/" />);
    expect(screen.getByText("Passo 1 de 4")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Em quais consoles você joga?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Nintendo/ }));
    expect(myPlatformsStore.get()).toEqual(["nintendo"]);
    next();
    expect(screen.getByRole("heading", { level: 1, name: "Que estilos você curte?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(screen.getByRole("heading", { level: 1, name: "Em quais consoles você joga?" })).toBeInTheDocument();
  });

  it("passos 2 e 3: estilos que curte e que dispensa; o curtido não aparece para dispensar", () => {
    render(<Comecar voltar="/" />);
    next();
    const rpg = screen.getByRole("button", { name: "RPG" });
    fireEvent.click(rpg);
    expect(rpg).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: "Pinball" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Mostrar todos os estilos" }));
    expect(screen.getByRole("button", { name: "Pinball" })).toBeInTheDocument();
    next();
    expect(screen.getByRole("heading", { level: 1, name: "E quais você dispensa?" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "RPG" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Terror" }));
    expect(gostoStore.get()).toMatchObject({ gosta: ["rpg"], evita: ["terror"] });
  });

  it("passo 4: jogos famosos dos seus consoles, busca por outro e terminar volta para onde estava", async () => {
    myPlatformsStore.set(["pc", "nintendo"]);
    render(<Comecar voltar="/match" />);
    next();
    next();
    next();
    expect(screen.getByRole("heading", { level: 1, name: "Jogos que você já amou" })).toBeInTheDocument();
    const zelda = await screen.findByRole("button", { name: "Zelda" });
    expect(fetchMock).toHaveBeenCalledWith("/api/comecar/jogos?plataformas=pc.nintendo");
    fireEvent.click(zelda);
    expect(zelda).toHaveAttribute("aria-pressed", "true");

    fireEvent.change(screen.getByRole("searchbox", { name: "Procurar outro jogo" }), { target: { value: "hades" } });
    const results = await screen.findByRole("list", { name: "Resultados da busca" });
    fireEvent.click(await within(results).findByRole("button", { name: "Hades" }));
    expect(gostoStore.get()?.amados.map((g) => g.slug)).toEqual(["zelda", "hades"]);

    fireEvent.click(screen.getByRole("button", { name: "Terminar" }));
    expect(gostoStore.get()?.feitoEm).toEqual(expect.any(Number));
    expect(platformPromptStore.get()).toBe(true);
    expect(push).toHaveBeenCalledWith("/match");
  });

  it("sem conta: convida a entrar em vez de mostrar os passos", () => {
    contaStore.set({ status: "anon", providers: ["google"] });
    render(<Comecar voltar="/" />);
    expect(screen.getByRole("button", { name: "Entrar com Google" })).toBeInTheDocument();
    expect(screen.queryByText("Passo 1 de 4")).toBeNull();
  });

  it("quem já configurou edita: vem preenchido, 'Fechar' não marca como pulado e o fim é 'Salvar'", () => {
    gostoStore.set({ ...EMPTY_GOSTO, gosta: ["rpg"], feitoEm: 5 });
    render(<Comecar voltar="/minha-lista" />);
    expect(screen.getByText("Meu gosto")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pular por agora" })).toBeNull();
    next();
    expect(screen.getByRole("button", { name: "RPG" })).toHaveAttribute("aria-pressed", "true");
    next();
    next();
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(gostoStore.get()?.feitoEm).toBeGreaterThan(5);
    expect(push).toHaveBeenCalledWith("/minha-lista");
    push.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(gostoStore.get()?.puladoEm).toBeNull();
    expect(push).toHaveBeenCalledWith("/minha-lista");
  });

  it("'Pular por agora' guarda que pulou e volta", () => {
    render(<Comecar voltar="/" />);
    fireEvent.click(screen.getByRole("button", { name: "Pular por agora" }));
    expect(gostoStore.get()).toMatchObject({ feitoEm: null, puladoEm: expect.any(Number) });
    expect(push).toHaveBeenCalledWith("/");
  });

  it("se a lista de jogos falhar, avisa e deixa terminar", async () => {
    fetchMock.mockImplementation(async () => new Response("{}", { status: 503 }));
    render(<Comecar voltar="/" />);
    next();
    next();
    next();
    expect(await screen.findByText(/Não foi possível carregar os jogos/)).toBeInTheDocument();
    await act(async () => {});
    await waitFor(() => expect(screen.getByRole("button", { name: "Terminar" })).toBeEnabled());
  });
});
