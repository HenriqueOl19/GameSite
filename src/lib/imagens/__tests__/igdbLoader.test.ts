import { describe, expect, it } from "vitest";
import igdbLoader from "../igdbLoader";

const U = "https://images.igdb.com/igdb/image/upload";

describe("loader das imagens do IGDB", () => {
  it("capas: escolhe o menor tamanho do IGDB que cobre a largura pedida, em WebP", () => {
    expect(igdbLoader({ src: `${U}/t_cover_big/co1.jpg`, width: 64 })).toBe(`${U}/t_cover_small/co1.webp`);
    expect(igdbLoader({ src: `${U}/t_cover_big/co1.jpg`, width: 256 })).toBe(`${U}/t_cover_big/co1.webp`);
    // Até 400 px a capa normal (264) basta: um pouco de ampliação no celular pesa bem menos que a 2x.
    expect(igdbLoader({ src: `${U}/t_cover_big/co1.jpg`, width: 384 })).toBe(`${U}/t_cover_big/co1.webp`);
    expect(igdbLoader({ src: `${U}/t_cover_big/co1.jpg`, width: 640 })).toBe(`${U}/t_cover_big_2x/co1.webp`);
    expect(igdbLoader({ src: `${U}/t_cover_small/co1.jpg`, width: 3840 })).toBe(`${U}/t_cover_big_2x/co1.webp`);
  });

  it("imagens largas (arte e capturas) usam os tamanhos largos", () => {
    expect(igdbLoader({ src: `${U}/t_1080p/ar5.jpg`, width: 640 })).toBe(`${U}/t_screenshot_big/ar5.webp`);
    expect(igdbLoader({ src: `${U}/t_1080p/ar5.jpg`, width: 1080 })).toBe(`${U}/t_720p/ar5.webp`);
    expect(igdbLoader({ src: `${U}/t_screenshot_big/sc9.jpg`, width: 1920 })).toBe(`${U}/t_1080p/sc9.webp`);
    expect(igdbLoader({ src: `${U}/t_screenshot_med/sc9.jpg`, width: 384 })).toBe(`${U}/t_screenshot_med/sc9.webp`);
  });

  it("outros tamanhos do IGDB mantêm o tamanho e só viram WebP; endereço de fora volta igual", () => {
    expect(igdbLoader({ src: `${U}/t_logo_med/cl1.png`, width: 640 })).toBe(`${U}/t_logo_med/cl1.webp`);
    expect(igdbLoader({ src: "https://avatars.steamstatic.com/a.jpg", width: 640 })).toBe("https://avatars.steamstatic.com/a.jpg");
    expect(igdbLoader({ src: "/cris.png", width: 64 })).toBe("/cris.png");
  });
});
