"use client";

import { createAuthClient } from "better-auth/client";
import type { Provider } from "@/lib/conta/config";
import { clearLoginError, setLoginError } from "./loginErro";

let client: ReturnType<typeof createAuthClient> | null = null;
const auth = () => (client ??= createAuthClient());

const TOO_MANY = "Muitas tentativas de entrar. Espere alguns segundos e tente de novo.";
const FAILED = "Não foi possível entrar agora. Tente de novo em instantes.";

/** Vai para o Google/Discord e volta para a página atual. Se falhar, mostra o aviso (LoginErrorToast). */
export async function signInWith(provider: Provider): Promise<void> {
  clearLoginError();
  try {
    const res = await auth().signIn.social({ provider, callbackURL: window.location.pathname + window.location.search });
    if (res?.error) setLoginError(res.error.status === 429 ? TOO_MANY : FAILED);
  } catch {
    setLoginError(FAILED);
  }
}

export async function signOutAuth(): Promise<void> {
  await auth().signOut();
}

export async function deleteAuthUser(): Promise<void> {
  const res = await auth().deleteUser();
  if (res.error) throw new Error(res.error.message ?? "não foi possível excluir");
}
