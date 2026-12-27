import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const signInWith = vi.fn<(p: string) => Promise<void>>(async () => {});
const signOutAuth = vi.fn(async () => {});
const deleteAuthUser = vi.fn(async () => {});
vi.mock("@/lib/browser/authClient", () => ({
  signInWith: (p: string) => signInWith(p),
  signOutAuth: () => signOutAuth(),
  deleteAuthUser: () => deleteAuthUser(),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

import { contaStore } from "@/lib/browser/conta";
import { AccountButton } from "../AccountButton";
import { ContaPanel } from "../ContaPanel";
import PrivacidadePage from "@/app/privacidade/page";

const USER = { name: "Ana Souza", email: "ana@x.com", image: null };

beforeEach(() => {
  for (const f of [signInWith, signOutAuth, deleteAuthUser]) f.mockClear();
  contaStore.set({ status: "loading" });
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("botão da conta no cabeçalho", () => {
  it("carregando ou desligada: não aparece", () => {
    const { container, rerender } = render(<AccountButton />);
    expect(container).toBeEmptyDOMElement();
    contaStore.set({ status: "off" });
    rerender(<AccountButton />);
    expect(container).toBeEmptyDOMElement();
  });

  it("sem sessão: 'Entrar' abre os provedores", async () => {
    contaStore.set({ status: "anon", providers: ["google", "discord"] });
    render(<AccountButton />);
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
    const menu = screen.getByRole("menu");
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Entrar com Discord" }));
    await waitFor(() => expect(signInWith).toHaveBeenCalledWith("discord"));
    expect(within(menu).getByRole("menuitem", { name: "Entrar com Google" })).toBeInTheDocument();
  });

  it("conectado: menu com a conta e 'Sair'", async () => {
    contaStore.set({ status: "user", providers: ["google"], user: USER });
    render(<AccountButton />);
    fireEvent.click(screen.getByRole("button", { name: "Sua conta: Ana Souza" }));
    const menu = screen.getByRole("menu");
    expect(menu).toHaveTextContent("ana@x.com");
    expect(within(menu).getByRole("menuitem", { name: "Minha conta" })).toHaveAttribute("href", "/conta");
    expect(within(menu).getByRole("menuitem", { name: "Meu gosto" })).toHaveAttribute("href", "/comecar");
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Sair" }));
    await waitFor(() => expect(signOutAuth).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByRole("button", { name: "Entrar" })).toBeInTheDocument());
  });

  it("com perfil público, o gosto fica no perfil (sem item no menu)", () => {
    contaStore.set({ status: "user", providers: ["google"], user: { ...USER, handle: "ana-u1" } });
    render(<AccountButton />);
    fireEvent.click(screen.getByRole("button", { name: "Sua conta: Ana Souza" }));
    const menu = screen.getByRole("menu");
    expect(within(menu).getByRole("menuitem", { name: "Meu perfil" })).toHaveAttribute("href", "/u/ana-u1");
    expect(within(menu).queryByRole("menuitem", { name: "Meu gosto" })).toBeNull();
  });
});

describe("página Minha conta", () => {
  it("desligada", () => {
    contaStore.set({ status: "off" });
    render(<ContaPanel />);
    expect(screen.getByText("As contas ainda não estão disponíveis no site. Sua lista continua salva neste navegador.")).toBeInTheDocument();
  });

  it("sem sessão: convite para entrar", () => {
    contaStore.set({ status: "anon", providers: ["google"] });
    render(<ContaPanel />);
    expect(screen.getByRole("heading", { name: "Entre para levar sua lista para qualquer aparelho" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Entrar com Google" }));
    expect(signInWith).toHaveBeenCalledWith("google");
    expect(screen.queryByRole("button", { name: "Entrar com Discord" })).not.toBeInTheDocument();
  });

  it("conectado: dados e excluir a conta (com confirmação)", async () => {
    contaStore.set({ status: "user", providers: ["google"], user: USER });
    render(<ContaPanel />);
    expect(screen.getByText("ana@x.com")).toBeInTheDocument();
    expect(screen.getByText("Seu nome, e-mail e foto, vindos do Google")).toBeInTheDocument();
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    fireEvent.click(screen.getByRole("button", { name: "Excluir minha conta" }));
    expect(deleteAuthUser).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Excluir minha conta" }));
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(await screen.findByRole("status")).toHaveTextContent("Sua conta e os jogos dela foram excluídos.");
  });

  it("falha ao excluir avisa", async () => {
    deleteAuthUser.mockRejectedValueOnce(new Error("x"));
    contaStore.set({ status: "user", providers: ["google"], user: USER });
    render(<ContaPanel />);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Excluir minha conta" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível excluir agora. Tente de novo.");
  });
});

describe("privacidade", () => {
  it("diz o que guarda e como excluir", () => {
    render(<PrivacidadePage />);
    expect(screen.getByRole("heading", { level: 1, name: "Privacidade" })).toBeInTheDocument();
    expect(screen.getByText(/nome, e-mail e foto/)).toBeInTheDocument();
    for (const l of screen.getAllByRole("link", { name: "Minha conta" })) expect(l).toHaveAttribute("href", "/conta");
    expect(screen.getByRole("heading", { name: "Avaliações" })).toBeInTheDocument();
    expect(screen.getAllByText(/enviado à OpenAI/)).toHaveLength(2);
    expect(screen.getByRole("heading", { name: "Fórum" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Perfil público" })).toBeInTheDocument();
    expect(screen.getByText(/só aparece no perfil se você ligar/)).toBeInTheDocument();
  });
});
