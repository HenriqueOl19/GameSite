import { describe, expect, it } from "vitest";
import { igdbImageUrl, igdbWebp, resizeIgdbUrl } from "../images";

describe("igdbImageUrl", () => {
  it("monta a URL da CDN do IGDB com o tamanho", () => {
    expect(igdbImageUrl("abc", "cover_big")).toBe("https://images.igdb.com/igdb/image/upload/t_cover_big/abc.jpg");
    expect(igdbImageUrl("xyz", "1080p")).toBe("https://images.igdb.com/igdb/image/upload/t_1080p/xyz.jpg");
  });
});

describe("resizeIgdbUrl", () => {
  it("troca o tamanho de uma URL do IGDB", () => {
    expect(resizeIgdbUrl("https://images.igdb.com/igdb/image/upload/t_1080p/xyz.jpg", "screenshot_med")).toBe(
      "https://images.igdb.com/igdb/image/upload/t_screenshot_med/xyz.jpg",
    );
  });

  it("deixa outras URLs como estão", () => {
    expect(resizeIgdbUrl("a.jpg", "screenshot_med")).toBe("a.jpg");
  });

  it("aceita o tamanho de capa em alta resolução", () => {
    expect(resizeIgdbUrl("https://images.igdb.com/igdb/image/upload/t_cover_big/abc.jpg", "cover_big_2x")).toBe(
      "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/abc.jpg",
    );
  });
});

describe("igdbWebp", () => {
  it("troca o tamanho e pede WebP ao IGDB", () => {
    expect(igdbWebp("https://images.igdb.com/igdb/image/upload/t_1080p/xyz.jpg", "screenshot_med")).toBe(
      "https://images.igdb.com/igdb/image/upload/t_screenshot_med/xyz.webp",
    );
  });

  it("deixa outras URLs como estão", () => {
    expect(igdbWebp("https://i.ytimg.com/vi/x/hqdefault.jpg", "screenshot_med")).toBe("https://i.ytimg.com/vi/x/hqdefault.jpg");
  });
});
