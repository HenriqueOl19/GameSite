/** Chamadas da comunidade (Útil, resposta que resolveu, perfil) a partir do navegador. */
import type { Profile } from "@/lib/comunidade/perfil";

export type { Profile };
export type ProfileResult = { status: "ok"; profile: Profile } | { status: "missing" } | { status: "off" } | { status: "error" };

async function post(url: string, method: string, body: unknown): Promise<Response | null> {
  try {
    return await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    return null;
  }
}

/** Liga/desliga o voto; null se falhar. */
export async function toggleHelpful(kind: "review" | "reply", id: number, on: boolean): Promise<{ count: number; voted: boolean } | null> {
  const res = await post("/api/util", "POST", { tipo: kind, id, on });
  return res?.ok ? ((await res.json()) as { count: number; voted: boolean }) : null;
}

export async function markSolution(topicId: number, replyId: number | null): Promise<boolean> {
  return Boolean((await post("/api/forum/solucao", "POST", { topico: topicId, resposta: replyId }))?.ok);
}

export async function fetchProfile(handle: string): Promise<ProfileResult> {
  try {
    const res = await fetch(`/api/perfil?u=${encodeURIComponent(handle)}`, { cache: "no-store" });
    if (res.status === 404) return { status: "missing" };
    if (!res.ok) return { status: "error" };
    const body = (await res.json()) as { enabled: boolean; profile: Profile | null };
    return body.enabled && body.profile ? { status: "ok", profile: body.profile } : { status: "off" };
  } catch {
    return { status: "error" };
  }
}

export type ProfileConfig = { showList: boolean; handle: string };

export async function fetchProfileConfig(): Promise<ProfileConfig | null> {
  try {
    const res = await fetch("/api/perfil/config", { cache: "no-store" });
    return res.ok ? ((await res.json()) as ProfileConfig) : null;
  } catch {
    return null;
  }
}

export async function saveShowList(showList: boolean): Promise<ProfileConfig | null> {
  const res = await post("/api/perfil/config", "PUT", { showList });
  return res?.ok ? ((await res.json()) as ProfileConfig) : null;
}
