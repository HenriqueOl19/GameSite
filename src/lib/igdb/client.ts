import "server-only";
import { getCredentials } from "./credentials";
import { createLimiter } from "./limiter";
import { getAccessToken } from "./token";

const limit = createLimiter({ perSecond: 4, concurrency: 8 });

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
      next: { revalidate },
    } as RequestInit),
  );
}

export async function igdbQuery<T>(endpoint: string, body: string, opts: { revalidate: number }): Promise<T[]> {
  const { clientId } = getCredentials();
  let res = await send(endpoint, body, await getAccessToken(), clientId, opts.revalidate);

  if (res.status === 401) {
    res = await send(endpoint, body, await getAccessToken({ forceRefresh: true }), clientId, opts.revalidate);
  } else if (res.status === 429) {
    await new Promise((r) => setTimeout(r, 1000));
    res = await send(endpoint, body, await getAccessToken(), clientId, opts.revalidate);
  }

  if (!res.ok) {
    throw new IgdbError(res.status, `IGDB ${endpoint} respondeu ${res.status}`);
  }
  return (await res.json()) as T[];
}
