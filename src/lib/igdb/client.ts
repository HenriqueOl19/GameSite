import "server-only";
import { getCredentials } from "./credentials";
import { createLimiter } from "./limiter";
import { getAccessToken } from "./token";

const limit = createLimiter({ perSecond: 4, concurrency: 8 });
const MAX_ATTEMPTS_429 = 3;

export class IgdbError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "IgdbError";
  }
}

function send(endpoint: string, body: string, token: string, clientId: string, revalidate: number) {
  return limit(() =>
    fetch(`https://api.igdb.com/v4/${endpoint}`, {
      method: "POST",
      headers: {
        "Client-ID": clientId,
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Content-Type": "text/plain",
      },
      body,
      // POST com Authorization só entra no cache do Next com force-cache explícito.
      cache: "force-cache",
      next: { revalidate },
    } as RequestInit),
  );
}

export async function igdbQuery<T>(endpoint: string, body: string, opts: { revalidate: number }): Promise<T[]> {
  const { clientId } = getCredentials();
  let res = await send(endpoint, body, await getAccessToken(), clientId, opts.revalidate);

  if (res.status === 401) {
    res = await send(endpoint, body, await getAccessToken({ forceRefresh: true }), clientId, opts.revalidate);
  }
  // 429: espera crescente (1 s, 2 s), no máximo 3 tentativas no total.
  for (let attempt = 1; res.status === 429 && attempt < MAX_ATTEMPTS_429; attempt++) {
    await new Promise((r) => setTimeout(r, 1000 * attempt));
    res = await send(endpoint, body, await getAccessToken(), clientId, opts.revalidate);
  }

  if (!res.ok) {
    throw new IgdbError(res.status, `IGDB ${endpoint} respondeu ${res.status}`);
  }
  return (await res.json()) as T[];
}
