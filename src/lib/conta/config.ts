/** Variáveis da conta (todas no .env.local e na Vercel; nunca no código). */
type Env = Record<string, string | undefined>;

export type Provider = "google" | "discord";
export const PROVIDER_LABEL: Record<Provider, string> = { google: "Google", discord: "Discord" };

/** Provedores com id e segredo configurados. */
export function enabledProviders(env: Env = process.env): Provider[] {
  const out: Provider[] = [];
  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) out.push("google");
  if (env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET) out.push("discord");
  return out;
}

/** A conta só liga com banco, segredo e pelo menos um provedor; senão o site segue só com o navegador. */
export function authConfigured(env: Env = process.env): boolean {
  return Boolean(env.DATABASE_URL && env.BETTER_AUTH_SECRET && enabledProviders(env).length > 0);
}

/** Endereço do site para os retornos do Google/Discord. */
export function authBaseURL(env: Env, siteUrl: string): string {
  const own = env.BETTER_AUTH_URL?.trim().replace(/\/+$/, "");
  // Na Vercel, um endereço localhost (copiado do .env.local) quebraria o retorno do Google: vale o do site.
  if (own && !(env.VERCEL && /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(own))) return own;
  return env.VERCEL ? siteUrl : "http://localhost:3000";
}

/** "o Google" ou "o Google ou o Discord", para os textos (sem provedor ligado, fala do Google). */
export function providerNames(providers: Provider[]): string {
  const list = providers.length ? providers : (["google"] as Provider[]);
  return list.map((p) => `o ${PROVIDER_LABEL[p]}`).join(" ou ");
}
