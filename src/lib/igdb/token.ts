import { getCredentials } from "./credentials";

let cached: { token: string; expiresAt: number } | null = null;
let inFlight: Promise<string> | null = null;

async function requestToken(): Promise<string> {
  const { clientId, clientSecret } = getCredentials();
  // Credenciais no corpo (não na URL), e nada de cache de fetch: o token só vive em memória.
  const res = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "client_credentials",
    }).toString(),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Falha ao obter token da Twitch (${res.status})`);
  }
  const data = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: data.access_token, expiresAt: Date.now() + (data.expires_in - 60) * 1000 };
  return cached.token;
}

export async function getAccessToken(opts: { forceRefresh?: boolean } = {}): Promise<string> {
  getCredentials();
  if (!opts.forceRefresh && cached && Date.now() < cached.expiresAt) {
    return cached.token;
  }
  // Chamadas simultâneas compartilham o mesmo pedido.
  if (!inFlight) {
    inFlight = requestToken().finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
}
