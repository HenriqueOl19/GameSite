import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contaStore } from "@/lib/browser/conta";
import { FollowButton } from "../perfil/FollowButton";

const signInWith = vi.hoisted(() => vi.fn());
vi.mock("@/lib/browser/authClient", () => ({ signInWith: (p: string) => signInWith(p), signOutAuth: vi.fn(), deleteAuthUser: vi.fn() }));

const USER = { status: "user" as const, providers: ["google" as const], user: { name: "Ana", email: "a@x.com", image: null } };
type Call = { url: string; method: string; body: unknown };
let calls: Call[];
let putStatus = 204;
function stub(state: { followers: number; following: boolean }) {
  calls = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    calls.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    if (method === "GET") return Response.json(state);
    return new Response(null, { status: method === "PUT" ? putStatus : 204 });
  }));
}

beforeEach(() => {
  signInWith.mockReset();
  putStatus = 204;
});
afterEach(() => vi.unstubAllGlobals());

describe("Seguir no perfil", () => {
  it("mostra os seguidores e segue com um clique", async () => {
    act(() => contaStore.set(USER));
    stub({ followers: 1, following: false });
    render(<FollowButton handle="bia-x-abc12345" mine={false} />);
    expect(await screen.findByText("1 seguidor")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Seguir" }));
    expect(await screen.findByRole("button", { name: "Seguindo" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("2 seguidores")).toBeInTheDocument();
    expect(calls.at(-1)).toEqual({ url: "/api/pessoas/seguir", method: "PUT", body: { u: "bia-x-abc12345" } });
  });

  it("deixa de seguir; se o servidor recusar, volta como estava", async () => {
    act(() => contaStore.set(USER));
    stub({ followers: 2, following: true });
    render(<FollowButton handle="bia-x-abc12345" mine={false} />);
    fireEvent.click(await screen.findByRole("button", { name: "Seguindo" }));
    expect(await screen.findByRole("button", { name: "Seguir" })).toBeInTheDocument();
    expect(calls.at(-1)?.method).toBe("DELETE");

    putStatus = 409;
    fireEvent.click(screen.getByRole("button", { name: "Seguir" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Não deu para seguir agora"));
    expect(screen.getByRole("button", { name: "Seguir" })).toBeInTheDocument();
    expect(screen.getByText("1 seguidor")).toBeInTheDocument();
  });

  it("sem conta: o botão leva ao login", async () => {
    act(() => contaStore.set({ status: "anon", providers: ["google"] }));
    stub({ followers: 0, following: false });
    render(<FollowButton handle="bia-x-abc12345" mine={false} />);
    fireEvent.click(await screen.findByRole("button", { name: "Seguir" }));
    expect(signInWith).toHaveBeenCalledWith("google");
  });

  it("no próprio perfil: só o número, com link para quem você segue", async () => {
    act(() => contaStore.set(USER));
    stub({ followers: 0, following: false });
    render(<FollowButton handle="ana-x-abc12345" mine />);
    expect(await screen.findByText("0 seguidores")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("link", { name: "Quem você segue" })).toHaveAttribute("href", "/seguindo");
  });
});
