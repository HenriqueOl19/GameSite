import "server-only";
import { isAdmin } from "@/lib/avaliacoes/admin";
import type { Db } from "./dados";
import { json, withUser } from "./rota";

/** Só para quem está em ADMIN_EMAILS; para os outros a rota "não existe" (404). */
export function asAdmin(request: Request, fn: (db: Db) => Promise<Response>): Promise<Response> {
  return withUser(request, async (user, db) => (isAdmin(user.email) ? fn(db) : json({ error: "não encontrado" }, 404)));
}
