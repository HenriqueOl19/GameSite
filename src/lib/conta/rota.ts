import "server-only";
import { getAuth, getSessionUser } from "./auth";
import type { Db } from "./dados";
import { getPool } from "./db";

type User = NonNullable<Awaited<ReturnType<typeof getSessionUser>>>;
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Mudanças só do próprio site: o navegador sempre manda Origin em POST/PUT/DELETE. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

/**
 * Roda uma mudança na conta de quem está conectado.
 * Respostas: 404 conta desligada, 403 de outro site, 401 sem sessão, 400 dado inválido, 503 banco fora.
 */
export async function withUser(request: Request, fn: (user: User, db: Db) => Promise<Response>): Promise<Response> {
  if (!getAuth()) return json({ error: "conta desligada" }, 404);
  if (request.method !== "GET" && !sameOrigin(request)) return json({ error: "origem" }, 403);
  try {
    const user = await getSessionUser(request);
    if (!user) return json({ error: "sem sessão" }, 401);
    return await fn(user, getPool() as unknown as Db);
  } catch {
    return json({ error: "indisponível" }, 503);
  }
}

/** Quem está conectado, se houver (para leituras públicas): null com conta desligada, sem sessão ou erro. */
export async function optionalUser(request: Request): Promise<User | null> {
  if (!getAuth()) return null;
  try {
    return await getSessionUser(request);
  } catch {
    return null;
  }
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export { json };
export const noContent = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
