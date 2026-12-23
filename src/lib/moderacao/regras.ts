/** Regras simples que barram o que obviamente não é avaliação/post, antes da moderação da OpenAI. */

export type RuleResult = { ok: true; text: string } | { ok: false; message: string };

const LINK = /(https?:\/\/|www\.)|[\p{L}\p{N}-]+\.(com|net|org|gg|io|br|tv|me|app|xyz|info|ly|co|link|site|shop|store)\b/iu;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE = /(?:\d[\s().-]*){8,}/;
const REPEAT = /(.)\1{5,}/u;

/** Tira espaços sobrando; no máximo uma linha em branco entre parágrafos. */
export function normalizeText(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.replace(/[^\S\n]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export type RuleOptions = { min?: number; max?: number; minWords?: number; singleLine?: boolean };

export function checkRules(raw: string, { min = 20, max = 1000, minWords = 4, singleLine = false }: RuleOptions = {}): RuleResult {
  const text = normalizeText(raw);
  const length = Array.from(text).length;
  if (singleLine && text.includes("\n")) return { ok: false, message: "Use uma linha só no título." };
  if (length < min) return { ok: false, message: `Escreva pelo menos ${min} caracteres.` };
  if (length > max) return { ok: false, message: `Use no máximo ${max.toLocaleString("pt-BR")} caracteres.` };
  if (text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < minWords) return { ok: false, message: `Escreva pelo menos ${minWords} palavras.` };
  if (LINK.test(text) || EMAIL.test(text) || PHONE.test(text)) return { ok: false, message: "Não use links, e-mails ou telefones." };
  if (REPEAT.test(text)) return { ok: false, message: "Evite repetir o mesmo caractere tantas vezes." };
  const letters = text.match(/\p{L}/gu) ?? [];
  if (letters.length >= 20 && letters.filter((c) => c !== c.toLowerCase()).length / letters.length > 0.7)
    return { ok: false, message: "Evite escrever tudo em maiúsculas." };
  return { ok: true, text };
}
