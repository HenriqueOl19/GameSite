/**
 * Busca por texto em duas consultas ao IGDB que se completam:
 * - `search "…"` acha palavras inteiras e apelidos (gta, re4), mas não pedaços ("zeld") e põe obscuros na frente;
 * - `name ~ *"…"*` acha pedaços do nome, mas não apelidos.
 * Aqui juntamos as duas e ordenamos pelo que a pessoa provavelmente quis.
 */
export type TextRow = { id?: unknown; name?: unknown; total_rating_count?: unknown };

/** Campo extra pedido nas duas consultas para ordenar por popularidade. */
export const POPULARITY_FIELD = "total_rating_count";

export function normalizeName(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Consulta "nome contém", dos mais populares para os menos. */
export const nameContainsQuery = (term: string, fields: string, where: string, limit: number) =>
  `fields ${fields},${POPULARITY_FIELD}; where name ~ *"${term}"* & ${where}; sort ${POPULARITY_FIELD} desc; limit ${limit};`;

/**
 * Junta as duas listas sem repetir. Na frente: nomes com uma palavra começando pelo texto e os achados pela busca do IGDB,
 * os mais populares primeiro. Depois: o texto só no meio de uma palavra ("gta" em "Ragtag").
 */
export function rankTextResults<T extends TextRow>(term: string, searchRows: T[], containsRows: T[], limit = Infinity): T[] {
  const q = normalizeName(term);
  const fromSearch = new Set(searchRows.map((r) => r.id));
  const seen = new Set<unknown>();
  const all: { row: T; tier: number; pop: number; order: number }[] = [];
  for (const row of [...searchRows, ...containsRows]) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    const name = normalizeName(typeof row.name === "string" ? row.name : "");
    const wordStart = q !== "" && (name.startsWith(q) || name.includes(` ${q}`));
    all.push({ row, tier: wordStart || fromSearch.has(row.id) ? 0 : 1, pop: typeof row.total_rating_count === "number" ? row.total_rating_count : 0, order: all.length });
  }
  all.sort((a, b) => a.tier - b.tier || b.pop - a.pop || a.order - b.order);
  return all.slice(0, limit).map((x) => x.row);
}

const startsWord = (term: string, row: TextRow) => {
  const q = normalizeName(term);
  const name = normalizeName(typeof row.name === "string" ? row.name : "");
  return q !== "" && (name.startsWith(q) || name.includes(` ${q}`));
};

/** Avaliações mínimas para um nome achado contar como "a pessoa acertou o nome". */
export const KNOWN_MIN_RATINGS = 20;

/**
 * Algum jogo conhecido tem uma palavra começando pelo texto? Sem isso, a pessoa provavelmente
 * escreveu diferente do nome ("rezident evil" só acha um jogo obscuro com esse nome).
 */
export function hasKnownWordStart(term: string, rows: TextRow[]): boolean {
  return rows.some((r) => startsWord(term, r) && typeof r.total_rating_count === "number" && r.total_rating_count >= KNOWN_MIN_RATINGS);
}

/** Junta os achados pelo som: depois dos nomes que começam exatamente pelo texto, antes do resto. */
export function mergeSoundResults<T extends TextRow>(term: string, ranked: T[], bySound: T[]): T[] {
  const q = normalizeName(term);
  const exact = ranked.filter((r) => normalizeName(typeof r.name === "string" ? r.name : "").startsWith(q));
  const rest = ranked.filter((r) => !exact.includes(r));
  return [...exact, ...bySound, ...rest];
}
