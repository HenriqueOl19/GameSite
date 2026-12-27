"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { signInWith } from "@/lib/browser/authClient";
import { useConta } from "@/lib/browser/conta";
import type { GameSummary } from "@/lib/catalog/types";
import type { ListInput } from "@/lib/listas/dados";
import { LIMITS, MAX_GAMES, MIN_GAMES } from "@/lib/listas/validar";

const FIELD =
  "w-full rounded-lg border border-white/15 bg-zinc-900 px-3 py-2.5 text-base text-zinc-100 placeholder:text-zinc-500 focus-visible:outline-2 focus-visible:outline-cyan-300 sm:text-sm";
const SMALL_BTN =
  "rounded-lg border border-white/10 px-2 py-1 text-xs font-semibold text-zinc-300 hover:bg-white/5 disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-cyan-300";

const EMPTY: ListInput = { title: "", description: "", numbered: false, isPublic: true, items: [] };

/** Criar (sem id) ou editar uma lista da comunidade. */
export function ListEditor({ id, initial }: { id?: number; initial?: ListInput }) {
  const conta = useConta();
  const router = useRouter();
  const uid = useId();
  const [list, setList] = useState<ListInput>(initial ?? EMPTY);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GameSummary[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) return;
    let alive = true;
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/busca?q=${encodeURIComponent(term)}`);
        const data = (await r.json()) as { games?: GameSummary[] };
        if (alive) setResults(Array.isArray(data.games) ? data.games : []);
      } catch {
        if (alive) setResults([]);
      }
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [query]);

  if (conta.status === "loading") return <div role="status" aria-label="Carregando" className="mt-8 h-64 animate-pulse rounded-2xl bg-zinc-800/50 motion-reduce:animate-none" />;
  if (conta.status !== "user")
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-white/15 p-8 text-center">
        <p className="text-zinc-300">Entre na sua conta para criar listas.</p>
        {conta.status === "anon" && conta.providers[0] && (
          <button type="button" onClick={() => void signInWith(conta.providers[0])} className="bg-brand-gradient mt-4 rounded-full px-5 py-2 text-sm font-bold text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
            Entrar
          </button>
        )}
      </div>
    );

  const inList = new Set(list.items.map((i) => i.game.slug));
  const shown = query.trim().length >= 2 ? results.filter((g) => !inList.has(g.slug)).slice(0, 6) : [];
  const full = list.items.length >= MAX_GAMES;
  const set = (patch: Partial<ListInput>) => setList((l) => ({ ...l, ...patch }));
  const move = (i: number, dir: -1 | 1) =>
    setList((l) => {
      const items = [...l.items];
      [items[i], items[i + dir]] = [items[i + dir], items[i]];
      return { ...l, items };
    });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const r = await fetch(id ? `/api/listas/${id}` : "/api/listas", { method: id ? "PUT" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(list) });
      const body = (await r.json().catch(() => ({}))) as { path?: string; message?: string; error?: string };
      if (r.ok && body.path) router.push(body.path);
      else setError(body.message ?? "Não foi possível salvar agora. Tente de novo.");
    } catch {
      setError("Não foi possível salvar agora. Tente de novo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
      <div className="flex flex-col gap-5">
        <div>
          <label htmlFor={`${uid}-t`} className="text-sm font-semibold text-zinc-200">
            Título
          </label>
          <input id={`${uid}-t`} value={list.title} onChange={(e) => set({ title: e.target.value })} maxLength={LIMITS.title[1]} required placeholder="Ex.: Co-op no sofá para jogar com a família" className={`${FIELD} mt-1`} />
        </div>
        <div>
          <label htmlFor={`${uid}-d`} className="text-sm font-semibold text-zinc-200">
            Descrição <span className="font-normal text-zinc-500">(opcional)</span>
          </label>
          <textarea id={`${uid}-d`} value={list.description} onChange={(e) => set({ description: e.target.value })} maxLength={LIMITS.description} rows={4} placeholder="Para quem é a lista, o que os jogos têm em comum…" className={`${FIELD} mt-1`} />
        </div>
        <label className="flex items-center gap-3 text-sm text-zinc-200">
          <input type="checkbox" checked={list.numbered} onChange={(e) => set({ numbered: e.target.checked })} className="h-5 w-5 accent-violet-500" />
          Lista numerada (ranking)
        </label>
        <fieldset className="flex flex-wrap gap-4 text-sm text-zinc-200">
          <legend className="mb-2 font-semibold">Quem vê</legend>
          <label className="flex items-center gap-2">
            <input type="radio" name={`${uid}-v`} checked={list.isPublic} onChange={() => set({ isPublic: true })} className="h-4 w-4 accent-violet-500" />
            Pública
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name={`${uid}-v`} checked={!list.isPublic} onChange={() => set({ isPublic: false })} className="h-4 w-4 accent-violet-500" />
            Só eu
          </label>
        </fieldset>
      </div>

      <div>
        <label htmlFor={`${uid}-q`} className="text-sm font-semibold text-zinc-200">
          Buscar jogo para adicionar
        </label>
        <input id={`${uid}-q`} value={query} onChange={(e) => setQuery(e.target.value)} disabled={full} placeholder={full ? `Limite de ${MAX_GAMES} jogos` : "Digite o nome do jogo"} className={`${FIELD} mt-1`} />
        {shown.length > 0 && (
          <ul className="mt-2 divide-y divide-white/5 rounded-xl border border-white/10 bg-zinc-950">
            {shown.map((g) => (
              <li key={g.slug} className="flex items-center gap-3 p-2">
                <Cover game={g} />
                <span className="min-w-0 flex-1 truncate text-sm text-zinc-100">
                  {g.name} {g.year && <span className="text-zinc-500">({g.year})</span>}
                </span>
                <button
                  type="button"
                  aria-label={`Adicionar ${g.name}`}
                  onClick={() => setList((l) => ({ ...l, items: [...l.items, { game: g, note: "" }] }))}
                  className="rounded-lg bg-violet-500/20 px-3 py-1.5 text-xs font-bold text-violet-100 hover:bg-violet-500/30 focus-visible:outline-2 focus-visible:outline-cyan-300"
                >
                  Adicionar
                </button>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-5 text-sm text-zinc-400">
          {list.items.length} de {MAX_GAMES} jogos {list.items.length < MIN_GAMES && `· mínimo ${MIN_GAMES}`}
        </p>
        {list.items.length > 0 && (
          <ol aria-label="Jogos da lista" className="mt-2 flex flex-col gap-3">
            {list.items.map((it, i) => (
              <li key={it.game.slug} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <div className="flex items-center gap-3">
                  {list.numbered && <span className="w-7 text-center font-display text-lg font-bold text-violet-200">{i + 1}</span>}
                  <Cover game={it.game} />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-zinc-100">{it.game.name}</span>
                  <button type="button" aria-label={`Subir ${it.game.name}`} disabled={i === 0} onClick={() => move(i, -1)} className={SMALL_BTN}>
                    ↑
                  </button>
                  <button type="button" aria-label={`Descer ${it.game.name}`} disabled={i === list.items.length - 1} onClick={() => move(i, 1)} className={SMALL_BTN}>
                    ↓
                  </button>
                  <button type="button" aria-label={`Remover ${it.game.name}`} onClick={() => setList((l) => ({ ...l, items: l.items.filter((x) => x.game.slug !== it.game.slug) }))} className={`${SMALL_BTN} hover:text-rose-200`}>
                    ✕
                  </button>
                </div>
                <label className="sr-only" htmlFor={`${uid}-n-${it.game.slug}`}>
                  Comentário sobre {it.game.name}
                </label>
                <textarea
                  id={`${uid}-n-${it.game.slug}`}
                  value={it.note}
                  maxLength={LIMITS.note}
                  rows={1}
                  placeholder="Por que ele está aqui? (opcional)"
                  onChange={(e) => setList((l) => ({ ...l, items: l.items.map((x) => (x.game.slug === it.game.slug ? { ...x, note: e.target.value } : x)) }))}
                  className="mt-2 w-full resize-y rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-base text-zinc-100 placeholder:text-zinc-500 focus-visible:outline-2 focus-visible:outline-cyan-300 sm:text-sm"
                />
              </li>
            ))}
          </ol>
        )}
      </div>
      <div className="border-t border-white/10 pt-6 lg:col-span-2">
        <SaveBar id={id} saving={saving} error={error} count={list.items.length} />
      </div>
    </form>
  );
}

function Cover({ game }: { game: GameSummary }) {
  return <div className="relative h-12 w-9 shrink-0 overflow-hidden rounded bg-zinc-800">{game.coverUrl && <Image src={game.coverUrl} alt="" fill sizes="36px" className="object-cover" />}</div>;
}

function SaveBar({ id, saving, error, count }: { id?: number; saving: boolean; error: string; count: number }) {
  return (
    <div className="flex max-w-md flex-col gap-3">
      {error && (
        <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-100">
          {error}
        </p>
      )}
      <button type="submit" disabled={saving} className="bg-brand-gradient rounded-full px-6 py-3 text-sm font-bold text-zinc-950 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
        {saving ? "Salvando…" : id ? "Salvar alterações" : "Publicar lista"}
      </button>
      {!id && count < MIN_GAMES && <p className="text-xs text-zinc-500">Adicione pelo menos {MIN_GAMES} jogos.</p>}
      <p className="text-xs text-zinc-500">Os textos passam por uma verificação automática contra conteúdo ofensivo.</p>
    </div>
  );
}
