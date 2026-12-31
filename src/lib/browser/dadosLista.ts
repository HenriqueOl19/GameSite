import type { GameSummary } from "@/lib/catalog/types";
import type { ListItem, ListStatus } from "./lista";

/** Baixar meus dados (planilha e JSON) e importar uma lista de outro lugar (nomes ou planilha). */

export const IMPORT_MAX = 300;
const NAME_MIN = 2;
const NAME_MAX = 120;

/** Na planilha, "Quero jogar" se separa em estante e vitrine (o site guarda os dois). */
export const EXPORT_STATUS_LABEL: Record<ListStatus, string> = {
  quero: "Quero jogar (já tenho)",
  desejo: "Quero jogar (falta comprar)",
  jogando: "Jogando",
  pausado: "Pausado",
  zerei: "Zerei",
};

/** Dia em Brasília (UTC−3), como o resto do site. */
const spDay = (ms: number | undefined) => (ms ? new Date(ms - 3 * 3_600_000).toISOString().slice(0, 10) : "");

function cell(v: string | number | null | undefined): string {
  const s = v === null || v === undefined ? "" : String(v);
  return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Planilha para Excel/Google Planilhas: ponto e vírgula (Excel em português) e BOM para os acentos. */
export function listToCsv(items: ListItem[], origin: string): string {
  const header = ["nome", "situação", "ano", "adicionado em", "zerado em", "preço-alvo (R$)", "horas na Steam", "link"];
  const rows = items.map((i) => [
    i.name,
    EXPORT_STATUS_LABEL[i.status],
    i.year,
    spDay(i.addedAt),
    i.status === "zerei" ? spDay(i.finishedAt) : "",
    i.target ? (i.target / 100).toFixed(2).replace(".", ",") : "",
    i.steamMinutes ? Math.round(i.steamMinutes / 60) : "",
    `${origin}/jogo/${i.slug}`,
  ]);
  return `\uFEFF${[header, ...rows].map((r) => r.map(cell).join(";")).join("\r\n")}\r\n`;
}

export function listToJson(items: ListItem[], now: number): string {
  return JSON.stringify({ site: "SavePoint", exportadoEm: new Date(now).toISOString(), total: items.length, jogos: items }, null, 2);
}

export type ImportRow = { name: string; year: number | null; status: ListStatus | null };

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9%()]+/g, " ")
    .trim();

const NAME_HEADERS = new Set(["nome", "name", "title", "titulo", "jogo", "game", "game name", "nome do jogo"]);
const STATUS_HEADERS = new Set(["situacao", "status", "estado"]);
const YEAR_HEADERS = new Set(["ano", "year", "release year", "ano de lancamento"]);

/** Situações de outros sites (Backloggd, planilhas) e do próprio SavePoint. */
const STATUS_WORDS: [ListStatus, string[]][] = [
  ["quero", ["quero jogar (ja tenho)", "na estante", "backlog", "owned", "tenho"]],
  ["desejo", ["quero jogar (falta comprar)", "quero jogar", "quero", "desejo", "lista de desejos", "wishlist", "want", "want to play", "na vitrine"]],
  ["jogando", ["jogando", "playing", "currently playing", "em andamento"]],
  ["pausado", ["pausado", "paused", "shelved", "on hold", "abandoned", "dropped", "abandonado", "larguei"]],
  ["zerei", ["zerei", "zerado", "zerou", "terminado", "completo", "completed", "complete", "finished", "beaten", "played", "mastered", "100%"]],
];
const STATUS_BY_WORD = new Map(STATUS_WORDS.flatMap(([st, words]) => words.map((w) => [w, st] as const)));
const statusOf = (s: string | undefined): ListStatus | null => (s ? (STATUS_BY_WORD.get(norm(s)) ?? null) : null);

function yearOf(s: string | undefined): number | null {
  const n = Number((s ?? "").trim());
  return Number.isInteger(n) && n >= 1970 && n <= 2100 ? n : null;
}

/** Uma linha de planilha (aspas com o separador ou aspas dobradas dentro). */
function splitRow(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

function detectSeparator(line: string): string | null {
  const counts = [";", ",", "\t"].map((s) => [s, line.split(s).length - 1] as const).sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 0 ? counts[0][0] : null;
}

/** Lê o texto colado ou o arquivo: um nome por linha, ou planilha com cabeçalho (coluna de nome obrigatória). */
export function parseImportText(text: string): ImportRow[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return [];
  const sep = detectSeparator(lines[0].replace(/^\uFEFF/, ""));
  const header = sep ? splitRow(lines[0].replace(/^\uFEFF/, ""), sep).map(norm) : [];
  const nameIdx = header.findIndex((h) => NAME_HEADERS.has(h));

  let rows: ImportRow[];
  if (sep && nameIdx >= 0) {
    const statusIdx = header.findIndex((h) => STATUS_HEADERS.has(h));
    const yearIdx = header.findIndex((h) => YEAR_HEADERS.has(h));
    rows = lines.slice(1).map((l) => {
      const cells = splitRow(l, sep);
      return { name: cells[nameIdx] ?? "", year: yearIdx >= 0 ? yearOf(cells[yearIdx]) : null, status: statusIdx >= 0 ? statusOf(cells[statusIdx]) : null };
    });
  } else {
    rows = lines.map((l) => {
      const name = l.replace(/^(?:[-*•]|\d{1,3}[.)])\s+/, "");
      const m = /\s*\((\d{4})\)\s*$/.exec(name);
      return { name: m ? name.slice(0, m.index) : name, year: m ? yearOf(m[1]) : null, status: null };
    });
  }

  const seen = new Set<string>();
  const out: ImportRow[] = [];
  for (const r of rows) {
    const name = r.name.replace(/\s+/g, " ").trim();
    const key = norm(name);
    if (name.length < NAME_MIN || name.length > NAME_MAX || !key || seen.has(key)) continue;
    seen.add(key);
    out.push({ ...r, name });
    if (out.length >= IMPORT_MAX) break;
  }
  return out;
}

/** O resultado da busca que mais parece o nome pedido: nome igual, depois o mesmo ano, senão o primeiro. */
export function pickMatch(row: ImportRow, results: GameSummary[]): GameSummary | null {
  if (results.length === 0) return null;
  const key = norm(row.name);
  const exact = results.filter((g) => norm(g.name) === key);
  const pool = exact.length > 0 ? exact : results;
  return (row.year !== null ? pool.find((g) => g.year === row.year) : undefined) ?? pool[0];
}
