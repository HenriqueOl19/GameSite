import { afterEach, describe, expect, it, vi } from "vitest";
import { ModerationUnavailable, moderate, moderationEnabled } from "../openai";

const ENV = { OPENAI_API_KEY: "sk-test" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

afterEach(() => vi.unstubAllGlobals());

describe("moderação da OpenAI", () => {
  it("liga só com a chave", () => {
    expect(moderationEnabled(ENV)).toBe(true);
    expect(moderationEnabled({})).toBe(false);
  });

  it("envia o texto e lê flagged", async () => {
    const fetchMock = vi.fn(async () => reply({ results: [{ flagged: false }] }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(moderate("Jogo bom demais", ENV)).resolves.toBe("ok");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.openai.com/v1/moderations");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer sk-test");
    expect(JSON.parse(init.body as string)).toEqual({ model: "omni-moderation-latest", input: "Jogo bom demais" });

    fetchMock.mockResolvedValueOnce(reply({ results: [{ flagged: true }] }));
    await expect(moderate("texto ruim", ENV)).resolves.toBe("flagged");
  });

  it("qualquer falha vira ModerationUnavailable", async () => {
    await expect(moderate("x", {})).rejects.toBeInstanceOf(ModerationUnavailable);
    vi.stubGlobal("fetch", vi.fn(async () => reply({ error: "x" }, 500)));
    await expect(moderate("x", ENV)).rejects.toBeInstanceOf(ModerationUnavailable);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("não é json")));
    await expect(moderate("x", ENV)).rejects.toBeInstanceOf(ModerationUnavailable);
    vi.stubGlobal("fetch", vi.fn(async () => reply({ results: [] })));
    await expect(moderate("x", ENV)).rejects.toBeInstanceOf(ModerationUnavailable);
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new DOMException("timeout", "TimeoutError"))));
    await expect(moderate("x", ENV)).rejects.toBeInstanceOf(ModerationUnavailable);
  });
});
