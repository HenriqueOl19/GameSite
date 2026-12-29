import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ListItem } from "@/lib/browser/lista";
import { goalsStore } from "@/lib/browser/metas";
import { myPlatformsStore } from "@/lib/browser/plataformas";
import { tierStore } from "@/lib/browser/tierList";
import { EMPTY_TIERS } from "@/lib/tierlist/tiers";
import { PlayerCardButton } from "../PlayerCardButton";

const items: ListItem[] = [
  { id: 1, slug: "hades", name: "Hades", coverUrl: null, year: 2020, rating: 93, genres: ["RPG"], platformFamilies: [], status: "jogando", addedAt: 1 },
  { id: 2, slug: "celeste", name: "Celeste", coverUrl: null, year: 2018, rating: 92, genres: ["Plataforma"], platformFamilies: [], status: "zerei", addedAt: 1 },
];

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "share");
  Reflect.deleteProperty(navigator, "canShare");
});

describe("PlayerCardButton", () => {
  it("abre a janela com a prévia do cartão feita a partir da lista", () => {
    render(<PlayerCardButton items={items} />);
    fireEvent.click(screen.getByRole("button", { name: "Meu cartão" }));
    const dialog = screen.getByRole("dialog", { name: "Seu cartão de jogador" });
    const img = within(dialog).getByRole("img", { name: "Prévia do seu cartão de jogador" });
    const src = new URL(img.getAttribute("src")!, "https://x");
    expect(src.pathname).toBe("/api/og/cartao");
    expect(src.searchParams.get("j")).toBe("hades");
    expect(src.searchParams.get("z")).toBe("1");
    expect(within(dialog).getByRole("link", { name: "Baixar imagem" })).toHaveAttribute("download", "meu-save-savepoint.png");
  });

  it("leva também as plataformas, a meta do ano e o favorito da tier list", () => {
    const year = new Date(Date.now() - 3 * 3600_000).getUTCFullYear();
    act(() => {
      myPlatformsStore.set(["pc", "nintendo"]);
      goalsStore.set({ [year]: 10 });
      // "sumiu" não está mais como zerado: o favorito é o primeiro da fileira S que ainda é zerado.
      tierStore.set({ ...EMPTY_TIERS, S: ["sumiu", "celeste"] });
    });
    render(<PlayerCardButton items={items} />);
    fireEvent.click(screen.getByRole("button", { name: "Meu cartão" }));
    const src = new URL(screen.getByRole("img", { name: "Prévia do seu cartão de jogador" }).getAttribute("src")!, "https://x");
    expect(src.searchParams.get("p")).toBe("pc,nintendo");
    expect(src.searchParams.get("m")).toMatch(/^\d+-10$/);
    expect(src.searchParams.get("s")).toBe("celeste");
    expect(src.searchParams.get("u")).toBe("celeste");
    act(() => {
      myPlatformsStore.set([]);
      goalsStore.set({});
      tierStore.set(EMPTY_TIERS);
    });
  });

  it("Esc fecha e o foco volta para o botão", () => {
    render(<PlayerCardButton items={items} />);
    const opener = screen.getByRole("button", { name: "Meu cartão" });
    fireEvent.click(opener);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(opener).toHaveFocus();
  });

  it("no celular, compartilha a própria imagem pelo menu do sistema", async () => {
    const share = vi.fn(async () => {});
    Object.assign(navigator, { share, canShare: () => true });
    vi.stubGlobal("fetch", vi.fn(async () => new Response(new Blob(["png"], { type: "image/png" }))));
    render(<PlayerCardButton items={items} />);
    fireEvent.click(screen.getByRole("button", { name: "Meu cartão" }));
    fireEvent.click(screen.getByRole("button", { name: "Compartilhar imagem" }));
    await waitFor(() => expect(share).toHaveBeenCalled());
    const arg = (share.mock.calls[0] as unknown as [{ files: File[] }])[0];
    expect(arg.files[0].name).toBe("meu-save-savepoint.png");
  });

  it("sem compartilhamento de arquivos no aparelho, só oferece baixar", () => {
    render(<PlayerCardButton items={items} />);
    fireEvent.click(screen.getByRole("button", { name: "Meu cartão" }));
    expect(screen.queryByRole("button", { name: "Compartilhar imagem" })).toBeNull();
    expect(screen.getByRole("link", { name: "Baixar imagem" })).toBeInTheDocument();
  });
});
