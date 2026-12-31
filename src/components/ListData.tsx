"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { EXPORT_STATUS_LABEL, IMPORT_MAX, listToCsv, listToJson, parseImportText, pickMatch, type ImportRow } from "@/lib/browser/dadosLista";
import { importToList, useList, type ListStatus } from "@/lib/browser/lista";
import type { GameSummary } from "@/lib/catalog/types";

const MAIN =
  "bg-brand-gradient pixel-corners px-5 py-2.5 text-sm font-bold text-zinc-950 hover:brightness-110 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";
const BTN =
  "pixel-corners border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-zinc-100 transition-colors hover:border-violet-400/60 hover:bg-violet-500/10 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300";
const SELECT =
  "rounded-lg border border-white/10 bg-zinc-900 px-2 py-1.5 text-sm text-zinc-100 focus-visible:outline-2 focus-visible:outline-cyan-300";
const STATUSES: ListStatus[] = ["desejo", "quero", "jogando", "pausado", "zerei"];
/** Buscas ao mesmo tempo: rápido sem estourar o limite do catálogo. */
const PARALLEL = 3;
const FILE_MAX = 1_000_000;

const games = (n: number) => (n === 1 ? "1 jogo" : `${n} jogos`);
const today = () => new Date(Date.now() - 3 * 3_600_000).toISOString().slice(0, 10);

function download(content: string, type: string, name: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

type Choice = ListStatus | "";
type Result = { row: ImportRow; game: GameSummary | null; choice: Choice };
type Phase = "idle" | "searching" | "review" | "done";

async function search(row: ImportRow): Promise<GameSummary | null> {
  try {
    const res = await fetch(`/api/busca?q=${encodeURIComponent(row.name)}`);
    if (!res.ok) return null;
    const data = (await res.json()) as { games?: GameSummary[] };
    return pickMatch(row, Array.isArray(data.games) ? data.games : []);
  } catch {
    return null;
  }
}

/** Baixar a lista (planilha e JSON) e importar uma lista de outro lugar (nomes ou planilha). */
export function ListData() {
  const list = useList();
  const items = list ? Object.values(list).sort((a, b) => b.addedAt - a.addedAt) : [];
  const [text, setText] = useState("");
  const [status, setStatus] = useState<ListStatus>("desejo");
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [total, setTotal] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(0);
  const cancelled = useRef(false);
  const id = useId().replace(/:/g, "");

  async function readFile(file: File | undefined) {
    if (!file) return;
    if (file.size > FILE_MAX) {
      setError("Arquivo grande demais. Envie uma planilha de até 1 MB.");
      return;
    }
    setError("");
    setText(await file.text());
  }

  async function find() {
    const rows = parseImportText(text);
    if (rows.length === 0) {
      setError("Cole os nomes dos jogos, um por linha, ou envie uma planilha com uma coluna de nome.");
      return;
    }
    setError("");
    cancelled.current = false;
    setPhase("searching");
    setTotal(rows.length);
    setProgress(0);
    const found: (GameSummary | null)[] = new Array(rows.length).fill(null);
    let next = 0;
    let done = 0;
    await Promise.all(
      Array.from({ length: Math.min(PARALLEL, rows.length) }, async () => {
        while (next < rows.length && !cancelled.current) {
          const i = next++;
          found[i] = await search(rows[i]);
          setProgress(++done);
        }
      }),
    );
    if (cancelled.current) {
      setPhase("idle");
      return;
    }
    // O mesmo jogo achado por dois nomes entra uma vez só.
    const seen = new Set<string>();
    const current = list ?? {};
    const reviewed: Result[] = [];
    rows.forEach((row, i) => {
      const game = found[i];
      if (game && seen.has(game.slug)) return;
      if (game) seen.add(game.slug);
      reviewed.push({ row, game, choice: game && !current[game.slug] ? (row.status ?? status) : "" });
    });
    setResults(reviewed);
    setPhase("review");
  }

  function add() {
    const entries = results.flatMap((r) => (r.game && r.choice ? [{ game: r.game, status: r.choice }] : []));
    importToList(entries);
    setAdded(entries.length);
    setPhase("done");
  }

  function reset() {
    setPhase("idle");
    setResults([]);
    setText("");
  }

  const matched = results.filter((r) => r.game);
  const missing = results.filter((r) => !r.game);
  const chosen = matched.filter((r) => r.choice).length;

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.4fr]">
      <section aria-labelledby={`${id}-baixar`} className="panel h-fit p-6">
        <h2 id={`${id}-baixar`} className="font-menu text-2xl font-semibold text-white">
          Baixar meus dados
        </h2>
        <p className="mt-2 text-sm text-zinc-300">
          Sua lista é sua. Baixe tudo o que está salvo: jogos, situação, datas, preço-alvo e horas da Steam.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => download(listToCsv(items, location.origin), "text/csv;charset=utf-8", `savepoint-minha-lista-${today()}.csv`)}
            className={MAIN}
          >
            Baixar planilha (CSV)
          </button>
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => download(listToJson(items, Date.now()), "application/json", `savepoint-minha-lista-${today()}.json`)}
            className={BTN}
          >
            Baixar JSON
          </button>
        </div>
        <p className="mt-4 text-xs text-zinc-500">
          {items.length === 0 ? "Sua lista está vazia por enquanto." : `${games(items.length)} na lista. A planilha abre no Excel e no Google Planilhas.`}
        </p>
      </section>

      <section aria-labelledby={`${id}-importar`} className="panel p-6">
        <h2 id={`${id}-importar`} className="font-menu text-2xl font-semibold text-white">
          Importar de outro lugar
        </h2>
        <p className="mt-2 text-sm text-zinc-300">
          Anota seus jogos numa planilha, no bloco de notas ou em outro site? Traga para cá. Você confere tudo antes de salvar.
        </p>

        {phase === "idle" && (
          <div className="mt-5 space-y-4">
            <label className="block text-sm font-semibold text-zinc-200">
              Nomes dos jogos, um por linha
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={7}
                placeholder={"Hades\nCeleste (2018)\nHollow Knight"}
                className="mt-2 block w-full rounded-lg border border-white/10 bg-zinc-900 p-3 text-base font-normal text-zinc-100 placeholder:text-zinc-600 focus-visible:outline-2 focus-visible:outline-cyan-300 sm:text-sm"
              />
            </label>
            <label className="block text-sm text-zinc-300">
              Ou envie um arquivo (.csv ou .txt)
              <input
                type="file"
                accept=".csv,.txt,text/csv,text/plain"
                onChange={(e) => readFile(e.target.files?.[0])}
                className="mt-2 block w-full text-sm text-zinc-300 file:mr-3 file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-zinc-100"
              />
            </label>
            <div className="flex flex-wrap items-end gap-4">
              <label className="text-sm text-zinc-300">
                <span className="block">Salvar como</span>
                <select value={status} onChange={(e) => setStatus(e.target.value as ListStatus)} className={`${SELECT} mt-1`}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {EXPORT_STATUS_LABEL[s]}
                    </option>
                  ))}
                </select>
              </label>
              <button type="button" onClick={find} className={MAIN}>
                Procurar jogos
              </button>
            </div>
            <p className="text-xs text-zinc-500">
              Planilha com cabeçalho: usamos a coluna de nome (nome, title, game) e, se houver, a de situação (status), inclusive a do Backloggd. Até {IMPORT_MAX} jogos por vez.
            </p>
            {error && (
              <p role="alert" className="text-sm text-rose-300">
                {error}
              </p>
            )}
          </div>
        )}

        {phase === "searching" && (
          <div className="mt-6" role="status">
            <p className="text-sm text-zinc-200">
              Procurando {progress} de {total}…
            </p>
            <div className="mt-2 h-2 rounded-full bg-white/5">
              <div className="bg-brand-gradient h-full rounded-full transition-[width]" style={{ width: `${total ? (progress / total) * 100 : 0}%` }} />
            </div>
            <button type="button" onClick={() => (cancelled.current = true)} className={`${BTN} mt-4`}>
              Cancelar
            </button>
          </div>
        )}

        {phase === "review" && (
          <div className="mt-6">
            <section aria-label="Jogos encontrados">
              <p className="text-sm text-zinc-300">
                Achamos {games(matched.length)}. Confira o jogo e a situação de cada um; escolha “Não importar” para pular.
              </p>
              <ul className="mt-4 max-h-[28rem] divide-y divide-white/5 overflow-auto border-y border-white/5">
                {matched.map((r) => {
                  const g = r.game!;
                  const inList = Boolean(list?.[g.slug]);
                  return (
                    <li key={g.slug} className="flex items-center gap-3 py-2.5">
                      <div className="relative h-14 w-10 shrink-0 overflow-hidden bg-zinc-800">
                        {g.coverUrl && <Image src={g.coverUrl} alt="" fill sizes="40px" className="object-cover" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">{g.name}</p>
                        <p className="truncate text-xs text-zinc-500">
                          {g.year ?? "sem data"}
                          {g.name.toLowerCase() !== r.row.name.toLowerCase() && ` · Você escreveu: ${r.row.name}`}
                        </p>
                      </div>
                      {inList ? (
                        <span className="text-xs text-zinc-400">Já está na sua lista</span>
                      ) : (
                        <select
                          aria-label={`Situação de ${g.name}`}
                          value={r.choice}
                          onChange={(e) => setResults((all) => all.map((x) => (x === r ? { ...x, choice: e.target.value as Choice } : x)))}
                          className={SELECT}
                        >
                          <option value="">Não importar</option>
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {EXPORT_STATUS_LABEL[s]}
                            </option>
                          ))}
                        </select>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
            {missing.length > 0 && (
              <details className="mt-4 text-sm text-zinc-400">
                <summary className="cursor-pointer">Não encontrados ({missing.length})</summary>
                <ul className="mt-2 list-inside list-disc">
                  {missing.map((r) => (
                    <li key={r.row.name}>{r.row.name}</li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-zinc-500">Confira a grafia ou procure esses pela busca do site.</p>
              </details>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" onClick={add} disabled={chosen === 0} className={MAIN}>
                {`Adicionar ${games(chosen)}`}
              </button>
              <button type="button" onClick={reset} className={BTN}>
                Começar de novo
              </button>
            </div>
          </div>
        )}

        {phase === "done" && (
          <div className="mt-6" role="status">
            <p className="text-sm text-emerald-300">{added === 1 ? "1 jogo adicionado à sua lista." : `${added} jogos adicionados à sua lista.`}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/minha-lista" className={MAIN}>
                Ver minha lista
              </Link>
              <button type="button" onClick={reset} className={BTN}>
                Importar mais
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
