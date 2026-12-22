import { describe, expect, it } from "vitest";
import { mapStoreIds } from "../ids";

describe("mapStoreIds", () => {
  it("lê os ids dos links e dos jogos externos", () => {
    const raw = {
      websites: [
        { type: 13, url: "https://store.steampowered.com/app/1245620/ELDEN_RING/" },
        { type: 24, url: "https://www.nintendo.com/store/products/elden-switch/" },
        { type: 10, url: "https://apps.apple.com/us/app/stardew-valley/id1406710800" },
      ],
      external_games: [
        { uid: "10000333", external_game_source: 36 },
        { uid: "9P3J32CTXLRZ", external_game_source: 11 },
        { uid: "1453375253", external_game_source: 5, url: "https://www.gog.com/en/game/stardew_valley" },
        { uid: "999", external_game_source: 1 },
      ],
    };
    expect(mapStoreIds(raw)).toEqual({
      steam: 1245620,
      gog: "1453375253",
      gogUrl: "https://www.gog.com/en/game/stardew_valley",
      xbox: "9P3J32CTXLRZ",
      playstation: "10000333",
      nintendoUrl: "https://www.nintendo.com/store/products/elden-switch/",
      appStore: "1406710800",
    });
  });

  it("links do Xbox e da PlayStation valem quando não há jogo externo", () => {
    const raw = {
      websites: [
        { type: 22, url: "https://www.xbox.com/en-US/games/store/hades/9P8DL6W0JBB8" },
        { type: 23, url: "https://store.playstation.com/en-us/concept/10001234" },
      ],
    };
    expect(mapStoreIds(raw)).toMatchObject({ xbox: "9P8DL6W0JBB8", playstation: "10001234", steam: null });
  });

  it("dados vazios ou estranhos dão tudo null", () => {
    expect(mapStoreIds(null)).toEqual({ steam: null, gog: null, gogUrl: null, xbox: null, playstation: null, nintendoUrl: null, appStore: null });
    expect(mapStoreIds({ websites: [{ type: 24, url: "http://inseguro.com" }], external_games: [{ uid: "../x", external_game_source: 36 }] }).playstation).toBeNull();
  });

  it("no Xbox, prefere o jogo externo com link da loja do Xbox", () => {
    const raw = {
      external_games: [
        { uid: "9MWR1NC6VQ6L", external_game_source: 11, url: "https://www.microsoft.com/en-us/p/-1-/9MWR1NC6VQ6L" },
        { uid: "C3D891Z6TNQM", external_game_source: 11, url: "https://www.xbox.com/en-us/games/store/stardew-valley/C3D891Z6TNQM" },
      ],
    };
    expect(mapStoreIds(raw).xbox).toBe("C3D891Z6TNQM");
  });

  it("link da Nintendo só vale no domínio da Nintendo", () => {
    expect(mapStoreIds({ websites: [{ type: 24, url: "https://evil.example.com/store/products/x/" }] }).nintendoUrl).toBeNull();
    expect(mapStoreIds({ websites: [{ type: 24, url: "https://nintendo.com.evil.io/x" }] }).nintendoUrl).toBeNull();
    expect(mapStoreIds({ websites: [{ type: 24, url: "https://www.nintendo.com/store/products/x/" }] }).nintendoUrl).toBe("https://www.nintendo.com/store/products/x/");
  });
});
