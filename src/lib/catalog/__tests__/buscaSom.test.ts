import { describe, expect, it } from "vitest";
import { matchBySound, soundKey, type SoundEntry } from "../buscaSom";

describe("soundKey: como a palavra soa para quem fala português", () => {
  it("y vira i, h some e letras dobradas viram uma", () => {
    expect(soundKey("Yōtei")).toBe("iotei");
    expect(soundKey("ghost")).toBe(soundKey("gost"));
    expect(soundKey("Hollow")).toBe(soundKey("olow"));
  });

  it("ph soa como f, k/q/c duro soam iguais, ce/ci soam como s", () => {
    expect(soundKey("phantom")).toBe(soundKey("fantom"));
    expect(soundKey("kart")).toBe(soundKey("cart"));
    expect(soundKey("quake")).toBe(soundKey("kake"));
    expect(soundKey("cyber")).toBe(soundKey("siber"));
  });

  it("knight soa como naite; ch, sh e x soam iguais", () => {
    expect(soundKey("knight")).toBe(soundKey("naite"));
    expect(soundKey("shadow")).toBe(soundKey("chadow"));
    expect(soundKey("xadow")).toBe(soundKey("shadow"));
  });

  it("m no fim da sílaba e ng no fim soam como n", () => {
    expect(soundKey("eldem")).toBe(soundKey("elden"));
    expect(soundKey("rim")).toBe(soundKey("ring"));
    expect(soundKey("campo")).toBe(soundKey("canpo"));
  });

  it("w soa como u e z como s", () => {
    expect(soundKey("witcher")).toBe(soundKey("uitcher"));
    expect(soundKey("zelda")).toBe(soundKey("selda"));
  });
});

const entries: SoundEntry[] = [
  { id: 1, name: "Ghost of Yōtei", pop: 900 },
  { id: 2, name: "Hollow Knight: Silksong", pop: 1500 },
  { id: 3, name: "The Witcher 3: Wild Hunt", pop: 5000 },
  { id: 4, name: "Yoshi's Island", pop: 400 },
  { id: 5, name: "Hades", pop: 3000 },
  { id: 6, name: "Hades II", pop: 2000 },
];

describe("matchBySound", () => {
  it("ioei acha Ghost of Yōtei", () => {
    expect(matchBySound("ioei", entries)).toContain(1);
  });

  it("várias palavras: todas precisam soar parecido", () => {
    expect(matchBySound("gost of ioei", entries)).toEqual([1]);
    expect(matchBySound("olou naite", entries)).toEqual([2]);
  });

  it("a última palavra pode estar pela metade", () => {
    expect(matchBySound("uitch", entries)).toEqual([3]);
  });

  it("os mais parecidos primeiro; empate, o mais popular", () => {
    expect(matchBySound("ades", entries).slice(0, 2)).toEqual([5, 6]);
  });

  it("palavras curtas precisam soar igual, sem letra de diferença", () => {
    expect(matchBySound("ade", entries)).toEqual([]);
  });

  it("texto que não soa como nada não acha nada", () => {
    expect(matchBySound("zzzzqq", entries)).toEqual([]);
    expect(matchBySound("", entries)).toEqual([]);
  });

  it("eldem rim acha Elden Ring", () => {
    expect(matchBySound("eldem rim", [{ id: 9, name: "Elden Ring", pop: 1 }])).toEqual([9]);
  });

  it("vogais iguais desempatam: quem escreve de ouvido erra mais as consoantes", () => {
    const list: SoundEntry[] = [
      { id: 1, name: "Yoshi's Island", pop: 5000 },
      { id: 2, name: "Ghost of Yōtei", pop: 900 },
    ];
    expect(matchBySound("ioei", list)).toEqual([2, 1]);
  });

  it("no empate, os jogos em alta vêm antes dos só populares", () => {
    const list: SoundEntry[] = [
      { id: 1, name: "Hades", pop: 5000 },
      { id: 2, name: "Hades II", pop: 100, hot: true },
    ];
    expect(matchBySound("ades", list)).toEqual([2, 1]);
  });

  it("com várias palavras, as de três letras aceitam uma letra de diferença", () => {
    expect(matchBySound("god of uor", [{ id: 7, name: "God of War", pop: 1 }])).toEqual([7]);
  });

  it("limita a quantidade", () => {
    expect(matchBySound("ades", entries, 1)).toEqual([5]);
  });
});
