import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ unstable_cache: (fn: (...a: unknown[]) => unknown) => fn }));

import { getSteamReviews, mapSteamReviews, steamAppId } from "../reviews";

const RAW = {
  response: {
    query_summary: { review_score_desc: "Overwhelmingly Positive", total_positive: 29614, total_negative: 782, total_reviews: 30396 },
    reviews: [
      {
        recommendationid: "111",
        author: { steamid: "7656", playtime_at_review: 1612 },
        review: "[b]Muito bom[/b]\nRoda <i>liso</i> [spoiler]final[/spoiler]",
        timestamp_created: 1645997612,
        voted_up: true,
        votes_up: 541,
      },
      { recommendationid: "222", author: { steamid: "1" }, review: "   ", voted_up: false, votes_up: 0, timestamp_created: 1 },
      { recommendationid: "333", author: {}, review: "Não gostei", voted_up: false, votes_up: 1, timestamp_created: 1700000000 },
    ],
  },
};

describe("steamAppId", () => {
  it("tira o número da URL da loja", () => {
    expect(steamAppId("https://store.steampowered.com/app/1245620")).toBe(1245620);
    expect(steamAppId("https://store.steampowered.com/app/1245620/ELDEN_RING/")).toBe(1245620);
  });
  it("outra URL não serve", () => {
    expect(steamAppId("https://example.com/app/1245620")).toBeNull();
    expect(steamAppId("https://store.steampowered.com/sub/123")).toBeNull();
    expect(steamAppId("nada")).toBeNull();
  });
});

describe("mapSteamReviews", () => {
  it("resumo em pt-BR, porcentagem e avaliações limpas", () => {
    const r = mapSteamReviews(RAW, 1245620)!;
    expect(r.summary).toEqual({ label: "Extremamente positivas", percentPositive: 97, total: 30396 });
    expect(r.reviews).toHaveLength(2);
    expect(r.reviews[0]).toEqual({
      id: "111",
      text: "Muito bom\nRoda liso final",
      recommended: true,
      hours: 27,
      createdAt: 1645997612,
      helpful: 541,
      url: "https://steamcommunity.com/profiles/7656/recommended/1245620/",
    });
    expect(r.reviews[1]).toMatchObject({ id: "333", hours: null, url: null, recommended: false });
  });

  it("texto longo é cortado na palavra com reticências", () => {
    const long = Array.from({ length: 200 }, () => "palavra").join(" ");
    const r = mapSteamReviews({ response: { query_summary: { total_reviews: 1 }, reviews: [{ recommendationid: "1", review: long, voted_up: true }] } }, 1)!;
    expect(r.reviews[0].text.length).toBeLessThanOrEqual(600);
    expect(r.reviews[0].text.endsWith("palavra…")).toBe(true);
  });

  it("sem avaliações ou resposta estranha, null", () => {
    expect(mapSteamReviews({ response: { query_summary: { total_reviews: 0 }, reviews: [] } }, 1)).toBeNull();
    expect(mapSteamReviews(null, 1)).toBeNull();
    expect(mapSteamReviews({ response: "x" }, 1)).toBeNull();
  });
});

describe("getSteamReviews", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("pede as mais úteis em português, sem chave", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => RAW });
    vi.stubGlobal("fetch", fetchMock);
    const r = await getSteamReviews(1245620);
    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.origin + url.pathname).toBe("https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/");
    expect(JSON.parse(url.searchParams.get("input_json")!)).toMatchObject({ appid: 1245620, languages: ["brazilian"], filter: 0, num_per_page: 6 });
    expect(url.searchParams.has("key")).toBe(false);
    expect(r?.reviews).toHaveLength(2);
  });

  it("Steam fora do ar vira null, sem erro", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 503, json: async () => ({}) }));
    await expect(getSteamReviews(1)).resolves.toBeNull();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("timeout")));
    await expect(getSteamReviews(1)).resolves.toBeNull();
  });
});
