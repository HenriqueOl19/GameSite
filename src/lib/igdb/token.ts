import { getCredentials } from "./credentials";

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

  const res = await fetch(url.toString(), { method: "POST", cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Falha ao obter token da Twitch (${res.status})`);
  }
  const data = (await res.json()) as { access_token: string; expires_in: number };
  cached = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
  };
  return cached.token;
}
