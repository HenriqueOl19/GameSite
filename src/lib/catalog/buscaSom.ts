/**
 * Busca por som: acha o jogo quando a pessoa escreve como ouve ("ioei" → Ghost of Yōtei, "naite" → Knight).
 * Cada palavra vira uma chave de como soa para quem fala português; depois comparamos as chaves
 * aceitando poucas letras de diferença.
 */
/** `hot`: está em alta agora (no empate, vem antes). */
export type SoundEntry = { id: number; name: string; pop: number; hot?: boolean };

const RULES: [RegExp, string][] = [
  [/igh/g, "ai"], // knight, night → nait
  [/^kn/g, "n"],
  [/ph/g, "f"],
  [/y/g, "i"],
  [/w/g, "u"],
  [/qu/g, "k"],
  [/q/g, "k"],
  [/c(?=[ei])/g, "s"],
  [/(sh|ch|x)/g, "X"], // ch, sh e x soam iguais (X maiúsculo só como marca)
  [/c/g, "k"],
  [/h/g, ""], // h mudo
  [/z/g, "s"],
  [/ng$/g, "n"], // ring → rin
  [/m(?=[^aeiou]|$)/g, "n"], // m no fim da sílaba soa como n (eldem → elden)
  [/(.)\1+/g, "$1"], // letras dobradas viram uma
];

/** Chave de som de uma palavra. */
export function soundKey(word: string): string {
  let s = word
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  for (const [re, to] of RULES) s = s.replace(re, to);
  // "e" final quase não soa (naite, fable): some quando sobra palavra.
  if (s.length > 3 && s.endsWith("e")) s = s.slice(0, -1);
  return s;
}

const words = (text: string) =>
  text
    .split(/[^\p{L}\p{N}]+/u)
    .map(soundKey)
    .filter((w) => w.length > 0);

/**
 * Letras de diferença aceitas: palavras curtas precisam soar igual. Com várias palavras,
 * as de três letras aceitam uma ("god of uor"), já que todas as outras também precisam bater.
 */
const tolerance = (len: number, multi: boolean) => (len <= 2 ? 0 : len === 3 ? (multi ? 1 : 0) : len <= 5 ? 1 : 2);
const vowels = (s: string) => s.replace(/[^aeiou]/g, "");

/** Distância de edição (com troca de duas letras vizinhas), parando cedo acima de `max`. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}

/** Quanto a palavra digitada se afasta da palavra do nome; `null` quando não soa parecido. */
function wordScore(typed: string, target: string, last: boolean, multi: boolean): number | null {
  const max = tolerance(typed.length, multi);
  const full = distance(typed, target, max);
  // Desempate pelas vogais: quem escreve de ouvido erra mais as consoantes ("ioei" é Yōtei, não Yoshi).
  if (full <= max) return full + 0.1 * distance(vowels(typed), vowels(target), 3);
  // A última palavra pode estar pela metade ("uitch" → witcher).
  if (last && typed.length >= 4 && target.length > typed.length) {
    const part = distance(typed, target.slice(0, typed.length), max);
    if (part <= max) return part + 0.5;
  }
  return null;
}

/** Ids dos jogos cujo nome soa como o texto: os mais parecidos primeiro; no empate, os em alta e depois os mais populares. */
export function matchBySound(query: string, entries: SoundEntry[], limit = 10): number[] {
  const typed = words(query);
  if (typed.length === 0 || typed.every((w) => w.length < 2)) return [];
  const found: { id: number; score: number; hot: number; pop: number }[] = [];
  for (const entry of entries) {
    const name = words(entry.name);
    let score = 0;
    let ok = true;
    for (let i = 0; i < typed.length && ok; i++) {
      let best: number | null = null;
      for (const w of name) {
        const s = wordScore(typed[i], w, i === typed.length - 1, typed.length > 1);
        if (s !== null && (best === null || s < best)) best = s;
      }
      if (best === null) ok = false;
      else score += best;
    }
    if (ok) found.push({ id: entry.id, score, hot: entry.hot ? 1 : 0, pop: entry.pop });
  }
  found.sort((a, b) => a.score - b.score || b.hot - a.hot || b.pop - a.pop);
  return found.slice(0, limit).map((f) => f.id);
}
