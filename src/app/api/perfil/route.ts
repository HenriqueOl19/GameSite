import { getAuth } from "@/lib/conta/auth";
import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";
import { json } from "@/lib/conta/rota";
import { handleCode } from "@/lib/comunidade/handle";
import { getProfile } from "@/lib/comunidade/perfil";

/** Perfil público (?u=handle), aberto a todos. */
export async function GET(request: Request) {
  if (!getAuth()) return json({ enabled: false, profile: null });
  const code = handleCode(new URL(request.url).searchParams.get("u") ?? "");
  if (!code) return json({ error: "não encontrado" }, 404);
  try {
    const profile = await getProfile(getPool() as unknown as Db, code);
    return profile ? json({ enabled: true, profile }) : json({ error: "não encontrado" }, 404);
  } catch {
    return json({ error: "indisponível" }, 503);
  }
}
