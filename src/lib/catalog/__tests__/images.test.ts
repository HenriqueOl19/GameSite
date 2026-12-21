import { describe, expect, it } from "vitest";
import { igdbImageUrl } from "../images";

describe("igdbImageUrl", () => {
  it("monta a URL da CDN do IGDB com o tamanho", () => {
    expect(igdbImageUrl("abc", "cover_big")).toBe("https://images.igdb.com/igdb/image/upload/t_cover_big/abc.jpg");
    expect(igdbImageUrl("xyz", "1080p")).toBe("https://images.igdb.com/igdb/image/upload/t_1080p/xyz.jpg");
  });
});
