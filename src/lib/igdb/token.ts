import { getCredentials } from "./credentials";

/** O token vale ~60 dias; guardamos no cache compartilhado do Next por 1 dia. */
const SHARED_CACHE_SECONDS = 86400;

let cached: { token: string; expiresAt: number } | null = null;

export async function getAccessToken(opts: { forceRefresh?: boolean } = {}): Promise<string> {
  const { clientId, clientSecret } = getCredentials();
  if (!opts.forceRefresh && cached && Date.now() < cached.expiresAt) {
    return cached.token;
  }

  const url = new URL("https://id.twitch.tv/oauth2/token");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("client_secret", clientSecret);
  url.searchParams.set("grant_type", "client_credentials");

  // Todas as instâncias do servidor usam o mesmo token (vindo do cache compartilhado),
  // então as consultas ao IGDB, que levam o token no cabeçalho, também batem no mesmo cache.
  // Só a renovação forçada (depois de um 401) ignora o cache.
  const res = await fetch(
    url.toString(),
    opts.forceRefresh
      ? { method: "POST", cache: "no-store" }
      : ({ method: "POST", cache: "force-cache", next: { revalidate: SHARED_CACHE_SECONDS } } as RequestInit),
  );
  if (!res.ok) {
    throw new Error(`Falha ao obter token da Twitch (${res.status})`);
  }
  const data = (await res.json()) as { access_token: string; expires_in: number };
  cached = {
    token: data.access_token,
    expiresAt: Date.now() + Math.min(data.expires_in - 60, SHARED_CACHE_SECONDS) * 1000,
  };
  return cached.token;
}
