import { describe, expect, it } from "vitest";
import { checkRules, normalizeText } from "../regras";

const ok = (text: string) => expect(checkRules(text)).toEqual({ ok: true, text: normalizeText(text) });
const bad = (text: string, message: string) => expect(checkRules(text)).toEqual({ ok: false, message });

describe("normalizeText", () => {
  it("tira espaços sobrando e guarda no máximo uma linha em branco", () => {
    expect(normalizeText("  Muito   bom\t jogo  ")).toBe("Muito bom jogo");
    expect(normalizeText("Linha 1  \n\n\n\nLinha 2")).toBe("Linha 1\n\nLinha 2");
  });
});

describe("checkRules", () => {
  it("aceita uma avaliação normal, com acentos e emoji", () => {
    ok("Jogo incrível, a história é ótima 😀 e o combate também.");
    ok("Zerei em 2023 com 45 horas e adorei cada minuto.");
    ok("Achei bom, kkk, mas o final decepciona um pouco.");
    ok("É ótimo 😀 demais, recomendo a todos");
  });

  it("tamanho e palavras", () => {
    bad("Muito bom!", "Escreva pelo menos 20 caracteres.");
    bad("a".repeat(5) + " " + "b".repeat(5) + " " + "c".repeat(5) + " ", "Escreva pelo menos 20 caracteres.");
    bad("palavra ".repeat(130), "Use no máximo 1.000 caracteres.");
    bad("Maravilhosoooo excelentíssimo", "Escreva pelo menos 4 palavras.");
  });

  it("links, e-mails e telefones", () => {
    for (const t of [
      "Compre barato em www.site.com agora mesmo",
      "Veja o guia completo em http://x.io pessoal",
      "Tem promoção em loja.com.br para quem quiser",
      "Me chama no fulano@x.com para jogar junto",
      "Chama no zap 11 99999-8888 para jogar junto",
      "Entra no servidor discord.gg/abc para jogarmos",
    ])
      bad(t, "Não use links, e-mails ou telefones.");
  });

  it("caractere repetido demais", () => {
    for (const t of ["Muito bom kkkkkk demais mesmo", "Que jogo top !!!!!! recomendo", "Gostei aaaaaa muito do final"])
      bad(t, "Evite repetir o mesmo caractere tantas vezes.");
  });

  it("tudo em maiúsculas só conta com 20+ letras", () => {
    bad("ESSE JOGO É MUITO BOM DEMAIS GENTE", "Evite escrever tudo em maiúsculas.");
    ok("Gostei de GTA V e RPG no geral, top");
  });

  it("limites configuráveis", () => {
    expect(checkRules("Dica: use o escudo no chefe", { min: 10, max: 30 }).ok).toBe(true);
  });

  it("mínimo de palavras e linha única (fórum)", () => {
    expect(checkRules("Valeu, funcionou!", { min: 10, max: 2000, minWords: 2 })).toEqual({ ok: true, text: "Valeu, funcionou!" });
    expect(checkRules("Valeuuuu!!!", { min: 10, minWords: 2 })).toEqual({ ok: false, message: "Escreva pelo menos 2 palavras." });
    expect(checkRules("Platina difícil\ndemais", { min: 10, max: 120, minWords: 2, singleLine: true })).toEqual({ ok: false, message: "Use uma linha só no título." });
    expect(checkRules("Platina impossível?", { min: 10, max: 120, minWords: 2, singleLine: true }).ok).toBe(true);
  });
});
