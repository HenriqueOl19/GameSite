import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ClubAdmin } from "../ClubAdmin";

const g = (slug: string, name: string) => ({ id: 1, slug, name, coverUrl: null, year: 2020, rating: 90, genres: [], platformFamilies: [] });
const PAGE = { month: "2027-01", game: g("celeste", "Celeste"), voting: { open: true, month: "2027-02", candidates: [g("hades", "Hades"), g("tunic", "Tunic")] } };

afterEach(() => vi.unstubAllGlobals());

function stub(getStatus = 200, putStatus = 204) {
  const calls: { method: string; body: unknown }[] = [];
  vi.stubGlobal("fetch", vi.fn(async (_url: string, init?: RequestInit) => {
    calls.push({ method: init?.method ?? "GET", body: init?.body ? JSON.parse(String(init.body)) : undefined });
    if ((init?.method ?? "GET") === "GET") return getStatus === 200 ? Response.json(PAGE) : new Response(null, { status: getStatus });
    return new Response(null, { status: putStatus });
  }));
  return calls;
}

describe("clube no /admin", () => {
  it("mostra o jogo do mês e troca um candidato pelo endereço do jogo", async () => {
    const calls = stub();
    render(<ClubAdmin />);
    const box = await screen.findByRole("region", { name: "Clube do jogo do mês" });
    expect(within(box).getByText(/Celeste/)).toBeInTheDocument();
    fireEvent.change(within(box).getByLabelText("Trocar Hades por (endereço do jogo)"), { target: { value: "gris" } });
    fireEvent.click(within(box).getAllByRole("button", { name: "Trocar" })[0]);
    expect(await within(box).findByText("Candidato trocado.")).toBeInTheDocument();
    expect(calls.find((c) => c.method === "PUT")?.body).toEqual({ month: "2027-02", old: "hades", slug: "gris" });
  });

  it("jogo inexistente: avisa", async () => {
    stub(200, 404);
    render(<ClubAdmin />);
    const box = await screen.findByRole("region", { name: "Clube do jogo do mês" });
    fireEvent.change(within(box).getByLabelText("Trocar Hades por (endereço do jogo)"), { target: { value: "nada" } });
    fireEvent.click(within(box).getAllByRole("button", { name: "Trocar" })[0]);
    expect(await within(box).findByRole("alert")).toHaveTextContent("Jogo não encontrado");
  });

  it("quem não é admin não vê nada", async () => {
    stub(404);
    const { container } = render(<ClubAdmin />);
    await new Promise((r) => setTimeout(r, 0));
    expect(container).toBeEmptyDOMElement();
  });
});
