import "server-only";

/** Moderação grátis da OpenAI (só conteúdo nocivo; não julga se é sobre o jogo). Chave só no ambiente. */
type Env = Record<string, string | undefined>;

export class ModerationUnavailable extends Error {}

export function moderationEnabled(env: Env = process.env): boolean {
  return Boolean(env.OPENAI_API_KEY);
}

export async function moderate(text: string, env: Env = process.env): Promise<"ok" | "flagged"> {
  const key = env.OPENAI_API_KEY;
  if (!key) throw new ModerationUnavailable("sem chave");
  try {
    const res = await fetch("https://api.openai.com/v1/moderations", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "omni-moderation-latest", input: text }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const body = (await res.json()) as { results?: { flagged?: unknown }[] };
    const flagged = body.results?.[0]?.flagged;
    if (typeof flagged !== "boolean") throw new Error("resposta inesperada");
    return flagged ? "flagged" : "ok";
  } catch (err) {
    throw new ModerationUnavailable(err instanceof Error ? err.message : "falha");
  }
}
