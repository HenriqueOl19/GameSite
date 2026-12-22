import "server-only";
import { betterAuth } from "better-auth";
import { SITE_URL } from "@/lib/site";
import { authBaseURL, authConfigured, enabledProviders } from "./config";
import { getPool } from "./db";

function createAuth() {
  const providers = enabledProviders();
  const env = process.env;
  return betterAuth({
    database: getPool()!,
    baseURL: authBaseURL(env, SITE_URL),
    secret: env.BETTER_AUTH_SECRET,
    socialProviders: {
      ...(providers.includes("google") ? { google: { clientId: env.GOOGLE_CLIENT_ID!, clientSecret: env.GOOGLE_CLIENT_SECRET! } } : {}),
      ...(providers.includes("discord") ? { discord: { clientId: env.DISCORD_CLIENT_ID!, clientSecret: env.DISCORD_CLIENT_SECRET! } } : {}),
    },
    // Google e Discord com o mesmo e-mail viram a mesma conta.
    account: { accountLinking: { enabled: true, trustedProviders: ["google", "discord"] } },
    // Os jogos da conta são apagados junto (on delete cascade nas nossas tabelas).
    user: { deleteUser: { enabled: true } },
  });
}

let auth: ReturnType<typeof createAuth> | null = null;

/** Better Auth, ou `null` quando a conta não está configurada. */
export function getAuth(): ReturnType<typeof createAuth> | null {
  if (!authConfigured()) return null;
  auth ??= createAuth();
  return auth;
}

/** Usuário da sessão do pedido (cookie), ou `null`. */
export async function getSessionUser(request: Request): Promise<{ id: string; name: string; email: string; image: string | null } | null> {
  const a = getAuth();
  if (!a) return null;
  const session = await a.api.getSession({ headers: request.headers });
  if (!session) return null;
  const { id, name, email, image } = session.user;
  return { id, name, email, image: image ?? null };
}
