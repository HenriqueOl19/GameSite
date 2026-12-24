"use client";

import { useEffect, useState } from "react";
import { useConta } from "@/lib/browser/conta";
import { signInWith } from "@/lib/browser/authClient";

export type MyClub = { member: boolean; vote: string | null; results: Record<string, number> | null };

/** Meu estado no clube (null enquanto carrega ou sem conta). */
export function useMyClub(): [MyClub | null, (next: MyClub) => void, boolean] {
  const conta = useConta();
  const signedIn = conta.status === "user";
  const [me, setMe] = useState<MyClub | null>(null);
  useEffect(() => {
    if (!signedIn) return;
    let alive = true;
    fetch("/api/clube/eu", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<MyClub>) : null))
      .then((v) => v && alive && setMe(v))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [signedIn]);
  return [signedIn ? me : null, setMe, signedIn];
}

/** Sem conta: abre o login com o primeiro provedor. */
export function useSignIn(): () => void {
  const conta = useConta();
  return () => {
    if (conta.status === "anon" && conta.providers[0]) void signInWith(conta.providers[0]);
  };
}
