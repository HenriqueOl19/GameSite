import { describe, expect, it } from "vitest";
import type { ListItem } from "@/lib/browser/lista";
import { cardQuery, parseCard } from "../cartao";

const item = (slug: string, extra: Partial<ListItem>): ListItem => ({
  id: slug.length,
  slug,
  name: slug,
  coverUrl: null,
  year: 2020,
  rating: 80,
  genres: [],
  platformFamilies: [],
  status: "quero",
  addedAt: 1,
  ...extra,
});

describe("cardQuery: o que vai no link do cartão", () => {
  it("leva até 3 jogos em andamento (os mais recentes), zerados, fila e os 3 estilos mais comuns", () => {
    const items = [
      item("a", { status: "jogando", addedAt: 1, genres: ["RPG"] }),
      item("b", { status: "jogando", addedAt: 4, genres: ["RPG", "Plataforma"] }),
      item("c", { status: "jogando", addedAt: 3 }),
      item("d", { status: "jogando", addedAt: 2 }),
      item("e", { status: "zerei", genres: ["Plataforma", "RPG", "Indie"] }),
      item("f", { status: "zerei", genres: ["Tiro"] }),
      item("g", { status: "quero", genres: ["Corrida"] }),
    ];
    const q = new URLSearchParams(cardQuery(items));
    expect(q.get("j")).toBe("b,c,d");
    expect(q.get("z")).toBe("2");
    expect(q.get("f")).toBe("1");
    expect(q.get("e")).toBe("RPG,Plataforma,Indie");
  });

  it("lista vazia vira um cartão zerado", () => {
    const q = new URLSearchParams(cardQuery([]));
    expect(q.get("j")).toBe("");
    expect(q.get("z")).toBe("0");
  });
});

describe("parseCard: o que o servidor aceita do link", () => {
  it("lê os dados e calcula o nível pelos zerados", () => {
    const card = parseCard(new URLSearchParams("j=hades,celeste&z=7&f=4&e=RPG,Plataforma"));
    expect(card).toEqual({ playing: ["hades", "celeste"], finished: 7, queue: 4, styles: ["RPG", "Plataforma"], level: 3 });
  });

  it("só aceita estilos que existem no site e slugs válidos (nada de texto livre no cartão)", () => {
    const card = parseCard(new URLSearchParams("j=hades,<script>,ok-1,a,b&e=RPG,Texto ofensivo,Plataforma,Tiro,Luta"));
    expect(card.playing).toEqual(["hades", "ok-1", "a"]);
    expect(card.styles).toEqual(["RPG", "Plataforma", "Tiro"]);
  });

  it("números estranhos viram zero e há um teto", () => {
    expect(parseCard(new URLSearchParams("z=-3&f=abc")).finished).toBe(0);
    expect(parseCard(new URLSearchParams("z=-3&f=abc")).queue).toBe(0);
    expect(parseCard(new URLSearchParams("z=999999")).finished).toBe(9999);
  });

  it("link sem nada: cartão de quem está começando", () => {
    expect(parseCard(new URLSearchParams(""))).toEqual({ playing: [], finished: 0, queue: 0, styles: [], level: 1 });
  });
});
