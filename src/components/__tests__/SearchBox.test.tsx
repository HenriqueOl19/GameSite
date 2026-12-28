import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

import { SearchBox } from "../SearchBox";

const RESPONSE = {
  games: [{ id: 1, slug: "elden-ring", name: "Elden Ring", coverUrl: null, year: 2022, rating: 94, genres: [] }],
  styles: [{ slug: "soulslike", name: "Soulslike" }],
};

async function typeAndWait(text: string) {
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: text } });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(250);
  });
}

describe("SearchBox", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    push.mockReset();
    fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(RESPONSE)));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("espera 250 ms depois de digitar e busca uma vez", async () => {
    render(<SearchBox />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "el" } });
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "eld" } });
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
    expect(screen.getByRole("searchbox")).not.toHaveAttribute("aria-controls");
    await typeAndWait("eld");
    const id = screen.getByRole("searchbox").getAttribute("aria-controls");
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
});
