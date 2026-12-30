import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

import { SearchBox } from "../SearchBox";
import { recentStore } from "@/lib/browser/vistos";

const RESPONSE = {
  games: [{ id: 1, slug: "elden-ring", name: "Elden Ring", coverUrl: null, year: 2022, rating: 94, genres: [] }],
  styles: [{ slug: "soulslike", name: "Soulslike" }],
};

async function typeAndWait(text: string) {
  fireEvent.change(screen.getByRole("combobox"), { target: { value: text } });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(250);
  });
}

describe("SearchBox", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    push.mockReset();
    recentStore.set([]);
    fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(RESPONSE)));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("espera 250 ms depois de digitar e busca uma vez", async () => {
    render(<SearchBox />);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "el" } });
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "eld" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(249);
    });
    expect(fetchMock).not.toHaveBeenCalled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/busca?q=eld");
  });

  it("o campo só aponta para a lista de resultados quando ela existe", async () => {
    render(<SearchBox />);
    expect(screen.getByRole("combobox")).not.toHaveAttribute("aria-controls");
    await typeAndWait("eld");
    const id = screen.getByRole("combobox").getAttribute("aria-controls");
    expect(id && document.getElementById(id)).toBeTruthy();
  });

  it("menos de 2 letras não busca", async () => {
    render(<SearchBox />);
    await typeAndWait("e");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("mostra os grupos Jogos e Estilos", async () => {
    render(<SearchBox />);
    await typeAndWait("eld");
    expect(screen.getByText("Jogos")).toBeInTheDocument();
    expect(screen.getByText("Estilos")).toBeInTheDocument();
  });

  it("clicar num jogo vai para a página do jogo", async () => {
    render(<SearchBox />);
    await typeAndWait("eld");
    fireEvent.click(screen.getByRole("option", { name: /Elden Ring/ }));
    expect(push).toHaveBeenCalledWith("/jogo/elden-ring");
  });

  it("clicar num estilo vai para a página do estilo", async () => {
    render(<SearchBox />);
    await typeAndWait("eld");
    fireEvent.click(screen.getByRole("option", { name: /Soulslike/ }));
    expect(push).toHaveBeenCalledWith("/estilo/soulslike");
  });

  it("Enter sem escolher nada vai para a página de resultados", async () => {
    render(<SearchBox />);
    await typeAndWait("eld");
    fireEvent.submit(screen.getByRole("search"));
    expect(push).toHaveBeenCalledWith("/busca?q=eld");
  });

  it("/ em qualquer lugar da página vai para a busca, menos quando já se está digitando", () => {
    render(
      <>
        <input aria-label="outro campo" />
        <SearchBox />
      </>,
    );
    const box = screen.getByRole("combobox", { name: "Buscar jogo ou estilo" });
    expect(box).toHaveAttribute("aria-keyshortcuts", "/ Control+K Meta+K");
    const other = screen.getByRole("textbox", { name: "outro campo" });
    other.focus();
    fireEvent.keyDown(other, { key: "/" });
    expect(document.activeElement).toBe(other);
    other.blur();
    const ev = new KeyboardEvent("keydown", { key: "/", bubbles: true, cancelable: true });
    document.body.dispatchEvent(ev);
    expect(document.activeElement).toBe(box);
    expect(ev.defaultPrevented).toBe(true);
  });

  it("Ctrl+K (ou Cmd+K) também vai para a busca", () => {
    render(<SearchBox />);
    const box = screen.getByRole("combobox");
    fireEvent.keyDown(document.body, { key: "k", ctrlKey: true });
    expect(document.activeElement).toBe(box);
    box.blur();
    fireEvent.keyDown(document.body, { key: "K", metaKey: true });
    expect(document.activeElement).toBe(box);
  });

  it("setas escolhem a sugestão e Enter abre", async () => {
    render(<SearchBox />);
    await typeAndWait("eld");
    const box = screen.getByRole("combobox");
    expect(box).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(box, { key: "ArrowDown" });
    const first = screen.getByRole("option", { name: /Elden Ring/ });
    expect(box).toHaveAttribute("aria-activedescendant", first.id);
    expect(first).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(box, { key: "ArrowDown" });
    expect(screen.getByRole("option", { name: "Soulslike" })).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(box, { key: "ArrowDown" });
    expect(first).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(box, { key: "ArrowUp" });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(push).toHaveBeenCalledWith("/estilo/soulslike");
  });

  it("busca vazia mostra os jogos vistos por último", () => {
    recentStore.set([
      { id: 9, slug: "hades", name: "Hades", coverUrl: null, year: 2020, rating: 93, genres: [], platformFamilies: [], viewedAt: 2 },
      { id: 8, slug: "celeste", name: "Celeste", coverUrl: null, year: 2018, rating: 91, genres: [], platformFamilies: [], viewedAt: 1 },
    ]);
    render(<SearchBox />);
    const box = screen.getByRole("combobox");
    fireEvent.focus(box);
    expect(screen.getByText("Vistos por último")).toBeInTheDocument();
    fireEvent.keyDown(box, { key: "ArrowDown" });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(push).toHaveBeenCalledWith("/jogo/hades");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sem jogos vistos, a busca vazia não abre nada", () => {
    render(<SearchBox />);
    fireEvent.focus(screen.getByRole("combobox"));
    expect(screen.queryByRole("listbox")).toBeNull();
  });
  it("no celular, a busca aberta ganha a largura toda e um botão para fechar", async () => {
    render(<SearchBox />);
    expect(screen.queryByRole("button", { name: "Fechar a busca" })).toBeNull();
    fireEvent.focus(screen.getByRole("combobox"));
    expect(screen.getByRole("search").className).toContain("max-sm:fixed");
    await typeAndWait("eld");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fechar a busca" }));
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Fechar a busca" })).toBeNull();
    expect(screen.getByRole("search").className).not.toContain("max-sm:fixed");
  });

  it("escolher um resultado fecha a busca e tira o foco do campo (fecha o teclado do celular)", async () => {
    render(<SearchBox />);
    const input = screen.getByRole("combobox");
    input.focus();
    await typeAndWait("eld");
    fireEvent.click(screen.getByRole("option", { name: /Elden Ring/ }));
    expect(document.activeElement).not.toBe(input);
    expect(screen.queryByRole("button", { name: "Fechar a busca" })).toBeNull();
  });
  it("com uma frase (3 palavras ou mais), oferece perguntar à IA", async () => {
    render(<SearchBox ai />);
    await typeAndWait("jogo de terror curto");
    const opt = screen.getByRole("option", { name: "Perguntar à IA: “jogo de terror curto”" });
    fireEvent.click(opt);
    expect(push).toHaveBeenCalledWith("/busca?pedido=jogo+de+terror+curto");
  });

  it("com poucas palavras, não oferece a IA", async () => {
    render(<SearchBox ai />);
    await typeAndWait("elden ring");
    expect(screen.queryByRole("option", { name: /Perguntar à IA/ })).toBeNull();
  });

  it("sem a IA ligada no site, a frase não vira pedido", async () => {
    render(<SearchBox />);
    await typeAndWait("jogo de terror curto");
    expect(screen.queryByRole("option", { name: /Perguntar à IA/ })).toBeNull();
  });
});
