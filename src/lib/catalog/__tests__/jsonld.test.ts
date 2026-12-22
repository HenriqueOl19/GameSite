import { describe, expect, it } from "vitest";
import { FULL } from "@/app/jogo/__tests__/fixture";
import { gameJsonLd, jsonLdScript } from "../jsonld";

describe("gameJsonLd", () => {
  it("monta um VideoGame com nota da crítica", () => {
    const ld = gameJsonLd(FULL, "https://site.test");
    expect(ld).toMatchObject({
      "@context": "https://schema.org",
      "@type": "VideoGame",
      name: "Elden Ring",
      url: "https://site.test/jogo/elden-ring",
      description: "Rise, Tarnished.",
      datePublished: "2022-02-25",
      gamePlatform: ["PC", "PlayStation"],
      genre: ["Role-playing (RPG)"],
      author: { "@type": "Organization", name: "FromSoftware" },
      aggregateRating: { "@type": "AggregateRating", ratingValue: 97, bestRating: 100, worstRating: 0, ratingCount: 10 },
    });
  });

  it("sem nota e sem campos, não traz chaves vazias", () => {
    const ld = gameJsonLd(
      { ...FULL, ratings: { critics: null, players: null }, summary: null, developer: null, release: { ...FULL.release, timestamp: null } },
      "https://site.test",
    );
    expect(ld).not.toHaveProperty("aggregateRating");
    expect(ld).not.toHaveProperty("description");
    expect(ld).not.toHaveProperty("author");
    expect(ld).not.toHaveProperty("datePublished");
  });

  it("o script escapa '<' para não fechar a tag", () => {
    expect(jsonLdScript({ name: "</script><b>" })).not.toContain("</script>");
  });
});
