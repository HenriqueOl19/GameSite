import "server-only";
import { unstable_cache } from "next/cache";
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

function send(endpoint: string, body: string, token: string, clientId: string) {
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
      // O cache fica no unstable_cache abaixo (chave = endpoint + corpo), não no fetch,
      // cuja chave incluiria o token.
      cache: "no-store",
    }),
  );
}

/** Chamada real ao IGDB: passa pela fila de 4 req/s, renova o token em 401 e repete em 429. */
async function fetchFromIgdb<T>(endpoint: string, body: string): Promise<T[]> {
  const { clientId } = getCredentials();
  let res = await send(endpoint, body, await getAccessToken(), clientId);

  if (res.status === 401) {
    res = await send(endpoint, body, await getAccessToken({ forceRefresh: true }), clientId);
  }
  // 429: espera crescente (1 s, 2 s), no máximo 3 tentativas no total.
  for (let attempt = 1; res.status === 429 && attempt < MAX_ATTEMPTS_429; attempt++) {
    await new Promise((r) => setTimeout(r, 1000 * attempt));
    res = await send(endpoint, body, await getAccessToken(), clientId);
  }

  if (!res.ok) {
    throw new IgdbError(res.status, `IGDB ${endpoint} respondeu ${res.status}`);
  }
  return (await res.json()) as T[];
}

// Uma função em cache por tempo de revalidação. Respostas vencidas continuam sendo servidas
// enquanto a nova é buscada em segundo plano; erros não entram no cache.
const cachedByRevalidate = new Map<number, (endpoint: string, body: string) => Promise<unknown[]>>();

export async function igdbQuery<T>(endpoint: string, body: string, opts: { revalidate: number }): Promise<T[]> {
  getCredentials();
  let cached = cachedByRevalidate.get(opts.revalidate);
  if (!cached) {
    cached = unstable_cache((e: string, b: string) => fetchFromIgdb<unknown>(e, b), ["igdb", String(opts.revalidate)], {
      revalidate: opts.revalidate,
    });
    cachedByRevalidate.set(opts.revalidate, cached);
  }
  return (await cached(endpoint, body)) as T[];
}
