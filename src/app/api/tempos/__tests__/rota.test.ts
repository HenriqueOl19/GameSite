import { beforeEach, describe, expect, it, vi } from "vitest";

const getTemposParaZerar = vi.hoisted(() => vi.fn());
vi.mock("@/lib/catalog/catalog", () => ({ getTemposParaZerar: (ids: number[]) => getTemposParaZerar(ids) }));

import { GET } from "../route";

beforeEach(() => {
  getTemposParaZerar.mockReset().mockResolvedValue({ 1: 3600 });
});

describe("/api/tempos", () => {
  it("tempos dos ids pedidos, com cache de um dia", async () => {
    const res = await GET(new Request("http://x/api/tempos?ids=1,2,abc,2"));
    expect(await res.json()).toEqual({ tempos: { 1: 3600 } });
    expect(getTemposParaZerar).toHaveBeenCalledWith([1, 2]);
    expect(res.headers.get("Cache-Control")).toContain("s-maxage=86400");
  });

  it("no máximo 100 ids; sem ids, vazio sem consultar", async () => {
    await GET(new Request(`http://x/api/tempos?ids=${Array.from({ length: 150 }, (_, i) => i + 1).join(",")}`));
    expect(getTemposParaZerar.mock.calls[0][0]).toHaveLength(100);
    getTemposParaZerar.mockClear();
    expect(await (await GET(new Request("http://x/api/tempos"))).json()).toEqual({ tempos: {} });
    expect(getTemposParaZerar).not.toHaveBeenCalled();
  });

  it("falha do catálogo: 503", async () => {
    getTemposParaZerar.mockRejectedValue(new Error("x"));
    expect((await GET(new Request("http://x/api/tempos?ids=1"))).status).toBe(503);
  });
});
