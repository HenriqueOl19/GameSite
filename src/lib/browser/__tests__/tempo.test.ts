import { describe, expect, it } from "vitest";
import { timeAgo } from "../tempo";

const NOW = Date.UTC(2026, 11, 23, 15, 0, 0);
const ago = (s: number) => timeAgo(NOW - s * 1000, NOW);

describe("timeAgo", () => {
  it("relativo em pt-BR", () => {
    expect(ago(10)).toBe("agora");
    expect(ago(60)).toBe("há 1 minuto");
    expect(ago(5 * 60)).toBe("há 5 minutos");
    expect(ago(3600)).toBe("há 1 hora");
    expect(ago(2 * 3600)).toBe("há 2 horas");
    expect(ago(30 * 3600)).toBe("ontem");
    expect(ago(3 * 86400)).toBe("há 3 dias");
    expect(ago(10 * 86400)).toBe("13/12/2026");
    expect(timeAgo(NOW + 5000, NOW)).toBe("agora");
  });
});
