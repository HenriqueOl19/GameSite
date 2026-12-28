import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

// Contraste WCAG entre duas cores hex.
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
// Tons do Tailwind usados nas etiquetas de nota (texto branco).
const TAILWIND: Record<string, string> = { "emerald-600": "#059669", "emerald-700": "#047857", "rose-600": "#e11d48", "rose-700": "#be123c" };
const toneBg = (file: string) => {
  const src = readFileSync(file, "utf8");
  return [...src.matchAll(/(high|low): "bg-([a-z]+-\d+) text-white"/g)].map((m) => m[2]);
};

describe("contraste das etiquetas de nota", () => {
  it.each(["src/components/GameCard.tsx", "src/components/RatingPills.tsx"])("%s: texto branco com contraste AA (4,5:1)", (file) => {
    const bgs = toneBg(file);
    expect(bgs.length).toBe(2);
    for (const bg of bgs) expect(ratio(TAILWIND[bg], "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });

  it("etiquetas rosa não usam texto branco", () => {
    for (const file of ["src/components/MyList.tsx", "src/components/revista/HomeMagazine.tsx"]) {
      expect(readFileSync(file, "utf8")).not.toMatch(/bg-violet-500 !?text-white/);
    }
    expect(ratio("#ff6f91", "#ffffff")).toBeLessThan(4.5);
  });
});
