"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { importToList, LIST_STATUS_LABEL, useList, type ListStatus } from "@/lib/browser/lista";
import { formatSteamTime, suggestStatus } from "@/lib/browser/steam";
import type { GameSummary } from "@/lib/catalog/types";

type Found = { game: GameSummary; minutes: number; recent: boolean };
type Library = { games: Found[]; notFound: number; total: number };
type Choice = ListStatus | "";

const STATUSES = Object.keys(LIST_STATUS_LABEL) as ListStatus[];
const PRIVACY_URL = "https://steamcommunity.com/my/edit/settings";
const ERRORS: Record<string, string> = {
  link: "Não reconhecemos esse link. Cole o endereço do seu perfil, como steamcommunity.com/id/seunome.",
  perfil: "Não achamos esse perfil na Steam. Confira o link.",
  indisponivel: "A importação da Steam está indisponível agora. Tente mais tarde.",
};
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

type Group = { key: string; title: string; items: Found[] };

function groupsOf(games: Found[]): Group[] {
  const recent = games.filter((g) => g.recent);
  const never = games.filter((g) => !g.recent && g.minutes === 0);
  const other = games.filter((g) => !g.recent && g.minutes > 0);
  return [
    { key: "recent", title: "Jogados nas últimas 2 semanas", items: recent },
    { key: "never", title: "Nunca abertos", items: never },
    { key: "other", title: "Outros jogos", items: other },
  ].filter((g) => g.items.length > 0);
}

const SELECT =
  "rounded-lg border border-white/10 bg-zinc-900 px-2 py-1.5 text-xs font-semibold text-zinc-100 focus-visible:outline-2 focus-visible:outline-cyan-300";

function ChoiceOptions() {
  return (
    <>
      <option value="">Não importar</option>
      {STATUSES.map((s) => (
        <option key={s} value={s}>
          {LIST_STATUS_LABEL[s]}
        </option>
      ))}
    </>
  );
}

/** Botão e janela para trazer os jogos de um perfil Steam para a Minha lista. */
export function SteamImport() {
  const list = useList();
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState("");
  const [state, setState] = useState<{ kind: "idle" | "loading" | "done" } | { kind: "error"; code: string } | { kind: "result"; lib: Library }>({ kind: "idle" });
  const [choices, setChoices] = useState<Record<string, Choice>>({});
  const [imported, setImported] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const inputId = useId();

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function close() {
    setOpen(false);
    setState({ kind: "idle" });
    opener.current?.focus();
  }

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setState({ kind: "loading" });
    try {
      const res = await fetch("/api/steam/biblioteca", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ perfil: profile }) });
      const body = (await res.json().catch(() => ({}))) as Partial<Library> & { error?: string };
      if (!res.ok || !Array.isArray(body.games)) {
        setState({ kind: "error", code: body.error ?? "indisponivel" });
        return;
      }
      const lib = { games: body.games, notFound: body.notFound ?? 0, total: body.total ?? body.games.length };
      setChoices(Object.fromEntries(lib.games.map((f) => [f.game.slug, suggestStatus(f.minutes, f.recent) ?? ""])));
      setState({ kind: "result", lib });
    } catch {
      setState({ kind: "error", code: "indisponivel" });
    }
  }

  const owned = list ?? {};
  const lib = state.kind === "result" ? state.lib : null;
  const fresh = lib ? lib.games.filter((f) => !(f.game.slug in owned)) : [];
  const already = lib ? lib.games.filter((f) => f.game.slug in owned) : [];
  const chosen = fresh.filter((f) => choices[f.game.slug]);

  function doImport() {
    if (!lib) return;
    importToList([
      ...chosen.map((f) => ({ game: f.game, status: choices[f.game.slug] as ListStatus, minutes: f.minutes })),
      // Já na lista: mantém a seção, só atualiza as horas.
      ...already.map((f) => ({ game: f.game, status: owned[f.game.slug].status, minutes: f.minutes })),
    ]);
    setImported(chosen.length);
    setState({ kind: "done" });
  }

  return (
    <>
      <button
        ref={opener}
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 pixel-corners border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-zinc-100 transition-colors hover:border-violet-400/60 hover:bg-violet-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 text-cyan-300" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
        </svg>
        Importar da Steam
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={(e) => e.target === e.currentTarget && close()}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${inputId}-t`}
            onKeyDown={(e) => e.key === "Escape" && close()}
            className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-2xl border border-white/10 bg-zinc-950 shadow-2xl shadow-black sm:rounded-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 p-5">
              <div>
                <h2 id={`${inputId}-t`} className="font-display text-xl font-bold text-white">
                  Importar da Steam
                </h2>
                <p className="mt-1 text-sm text-zinc-400">Traga os jogos da sua biblioteca para a Minha lista, com as horas jogadas.</p>
              </div>
              <button type="button" onClick={close} aria-label="Fechar" className="rounded-lg p-2 text-zinc-400 hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300">
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>

            <div className="min-h-0 overflow-y-auto p-5">
              {state.kind === "done" ? (
                <div className="py-6 text-center">
                  <p role="status" className="text-lg font-semibold text-white">
                    {imported === 1 ? "1 jogo importado para a sua lista." : `${imported} jogos importados para a sua lista.`}
                  </p>
                  {already.length > 0 && <p className="mt-1 text-sm text-zinc-400">As horas dos jogos que já estavam na lista foram atualizadas.</p>}
                  <button type="button" onClick={close} className="bg-brand-gradient mt-5 rounded-full px-5 py-2 text-sm font-bold text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
                    Ver minha lista
                  </button>
                </div>
              ) : (
                <>
                  <form onSubmit={search} className="flex flex-col gap-2">
                    <label htmlFor={inputId} className="text-sm font-semibold text-zinc-200">
                      Link do seu perfil Steam
                    </label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        ref={inputRef}
                        id={inputId}
                        value={profile}
                        onChange={(e) => setProfile(e.target.value)}
                        placeholder="steamcommunity.com/id/seunome"
                        required
                        maxLength={300}
                        className="min-w-0 flex-1 rounded-lg border border-white/15 bg-zinc-900 px-3 py-2.5 text-base text-zinc-100 placeholder:text-zinc-500 focus-visible:outline-2 focus-visible:outline-cyan-300 sm:text-sm"
                      />
                      <button
                        type="submit"
                        disabled={state.kind === "loading"}
                        className="bg-brand-gradient rounded-lg px-4 py-2.5 text-sm font-bold text-zinc-950 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                      >
                        {state.kind === "loading" ? "Buscando…" : "Buscar jogos"}
                      </button>
                    </div>
                    <p className="text-xs text-zinc-500">No app ou site da Steam, abra seu perfil e copie o endereço. Os detalhes dos jogos precisam estar públicos.</p>
                  </form>

                  {state.kind === "error" &&
                    (state.code === "privado" ? (
                      <div role="alert" className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">
                        Não conseguimos ver seus jogos. Na Steam, deixe <strong>Detalhes dos jogos</strong> como <strong>Público</strong> nas{" "}
                        <a href={PRIVACY_URL} target="_blank" rel="noreferrer" className="font-semibold underline">
                          configurações de privacidade do perfil
                        </a>{" "}
                        e tente de novo.
                      </div>
                    ) : (
                      <p role="alert" className="mt-4 rounded-xl border border-rose-400/30 bg-rose-400/10 p-4 text-sm text-rose-100">
                        {ERRORS[state.code] ?? ERRORS.indisponivel}
                      </p>
                    ))}

                  {lib && (
                    <div className="mt-6">
                      <p className="text-sm text-zinc-300">
                        <strong className="text-white">{plural(lib.games.length, "jogo encontrado", "jogos encontrados")}</strong>
                        {lib.notFound > 0 && <> · {lib.notFound} não estão no catálogo</>}
                        {already.length > 0 && <> · {plural(already.length, "já está na sua lista", "já estão na sua lista")} (só as horas mudam)</>}
                      </p>
                      {groupsOf(fresh).map((group) => (
                        <section key={group.key} aria-label={group.title} className="mt-5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-white">
                              {group.title} <span className="font-normal text-zinc-500">({group.items.length})</span>
                            </h3>
                            <div className="flex items-center gap-2 text-xs text-zinc-400">
                              <span aria-hidden="true">Todos para</span>
                              <select
                                aria-label={`Todos os jogos de ${group.title} para`}
                                className={SELECT}
                                value=""
                                onChange={(e) => {
                                  const v = e.target.value === "-" ? "" : (e.target.value as Choice);
                                  setChoices((c) => ({ ...c, ...Object.fromEntries(group.items.map((f) => [f.game.slug, v])) }));
                                }}
                              >
                                <option value="" disabled hidden>
                                  Escolher…
                                </option>
                                <option value="-">Não importar</option>
                                {STATUSES.map((s) => (
                                  <option key={s} value={s}>
                                    {LIST_STATUS_LABEL[s]}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                          <ul className="mt-2 divide-y divide-white/5">
                            {group.items.map((f) => (
                              <li key={f.game.slug} className="flex items-center gap-3 py-2">
                                <div className="relative h-12 w-9 shrink-0 overflow-hidden rounded bg-zinc-800">
                                  {f.game.coverUrl && <Image src={f.game.coverUrl} alt="" fill sizes="36px" className="object-cover" />}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-semibold text-zinc-100">{f.game.name}</p>
                                  <p className="text-xs text-zinc-500">{formatSteamTime(f.minutes)}</p>
                                </div>
                                <label className="sr-only" htmlFor={`${inputId}-${f.game.slug}`}>
                                  Seção de {f.game.name}
                                </label>
                                <select
                                  id={`${inputId}-${f.game.slug}`}
                                  className={SELECT}
                                  value={choices[f.game.slug] ?? ""}
                                  onChange={(e) => setChoices((c) => ({ ...c, [f.game.slug]: e.target.value as Choice }))}
                                >
                                  <ChoiceOptions />
                                </select>
                              </li>
                            ))}
                          </ul>
                        </section>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {lib && state.kind === "result" && (
              <div className="flex items-center justify-end gap-3 border-t border-white/10 p-4">
                <button
                  type="button"
                  onClick={doImport}
                  disabled={chosen.length === 0 && already.length === 0}
                  className="bg-brand-gradient rounded-full px-5 py-2.5 text-sm font-bold text-zinc-950 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                >
                  {chosen.length === 1 ? "Importar 1 jogo" : `Importar ${chosen.length} jogos`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
