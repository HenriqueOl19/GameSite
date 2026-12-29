import { beforeEach, describe, expect, it, vi } from "vitest";

const getJogoBase = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({ getJogoBase: (slug: string) => getJogoBase(slug) }));

import { GET } from "../route";

const call = (slug: string) => GET(new Request(`https://x/jogo/${slug}/lembrete`), { params: Promise.resolve({ slug }) });
const future = Math.floor(Date.now() / 1000) + 30 * 86400;

beforeEach(() => getJogoBase.mockReset());

describe("arquivo de lembrete do lançamento", () => {
  it("baixa o .ics do jogo que ainda vai sair", async () => {
    getJogoBase.mockResolvedValue({ slug: "hades-ii", name: "Hades II", release: { timestamp: future, year: 2027, month: 1, quarter: 1, precision: "day" } });
    const res = await call("hades-ii");
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/calendar");
    expect(res.headers.get("Content-Disposition")).toBe('attachment; filename="lancamento-hades-ii.ics"');
    expect(await res.text()).toContain("SUMMARY:Lançamento: Hades II");
  });

  it("sem dia exato, já lançado ou jogo que não existe: 404", async () => {
    getJogoBase.mockResolvedValueOnce({ slug: "a", name: "A", release: { timestamp: null, year: 2027, month: null, quarter: null, precision: "year" } });
    expect((await call("a")).status).toBe(404);
    getJogoBase.mockResolvedValueOnce({ slug: "b", name: "B", release: { timestamp: 1, year: 1970, month: 1, quarter: 1, precision: "day" } });
    expect((await call("b")).status).toBe(404);
    getJogoBase.mockResolvedValueOnce(null);
    expect((await call("c")).status).toBe(404);
  });

  it("slug inválido nem consulta o IGDB", async () => {
    expect((await call("../x")).status).toBe(404);
    expect(getJogoBase).not.toHaveBeenCalled();
  });
});
