"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { FollowedGame } from "@/lib/avisos/seguir";
import { useConta } from "./conta";

export type { FollowedGame };
/** null: ainda não carregou (ou sem conta). */
type State = { owner: string | null; follows: FollowedGame[] | null };

let state: State = { owner: null, follows: null };
const listeners = new Set<() => void>();
function set(next: State) {
  state = next;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const EMPTY: State = { owner: null, follows: null };
let loading: string | null = null;

async function load(owner: string): Promise<void> {
  if (loading === owner) return;
  loading = owner;
  try {
    const res = await fetch("/api/seguir", { cache: "no-store" });
    const body = res.ok ? ((await res.json()) as { follows?: unknown }) : {};
    const follows = Array.isArray(body.follows) ? (body.follows as FollowedGame[]).filter((f) => typeof f?.slug === "string") : [];
    set({ owner, follows });
  } catch {
    set({ owner, follows: [] });
  } finally {
    loading = null;
  }
}

/** Jogos seguidos por quem está conectado (carregados uma vez por conta). null enquanto carrega ou sem conta. */
export function useFollows(): FollowedGame[] | null {
  const conta = useConta();
  const owner = conta.status === "user" ? conta.user.email : null;
  const s = useSyncExternalStore(subscribe, () => state, () => EMPTY);
  useEffect(() => {
    if (owner && state.owner !== owner) void load(owner);
  }, [owner]);
  return owner && s.owner === owner ? s.follows : null;
}

/** Segue ou deixa de seguir; muda na hora e desfaz se o servidor recusar. Devolve se deu certo. */
export async function setFollowing(game: FollowedGame, on: boolean): Promise<boolean> {
  const before = state;
  const list = state.follows ?? [];
  const without = list.filter((f) => f.slug !== game.slug);
  set({ ...state, follows: on ? [...without, game].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")) : without });
  try {
    const res = await fetch("/api/seguir", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jogo: game.slug, on }) });
    if (!res.ok) throw new Error(String(res.status));
    return true;
  } catch {
    set(before);
    return false;
  }
}

/** Só para testes. */
export function resetFollowsForTests() {
  state = { owner: null, follows: null };
  loading = null;
}
