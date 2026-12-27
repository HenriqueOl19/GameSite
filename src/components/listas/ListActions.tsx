"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signInWith } from "@/lib/browser/authClient";
import { useConta } from "@/lib/browser/conta";
import { listStore, saveToList } from "@/lib/browser/lista";
import type { GameSummary } from "@/lib/catalog/types";
import { ShareButton } from "../ShareButton";

const BTN =
  "inline-flex items-center gap-2 pixel-corners border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-zinc-100 transition-colors hover:border-violet-400/60 hover:bg-violet-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:opacity-60";

/** Curtir, compartilhar, salvar os jogos, denunciar; o dono vê Editar e Excluir. */
export function ListActions({ id, title, likes, games }: { id: number; title: string; likes: number; games: GameSummary[] }) {
  const conta = useConta();
  const router = useRouter();
  const signedIn = conta.status === "user";
  const [state, setState] = useState<{ likes: number; liked: boolean; mine: boolean }>({ likes, liked: false, mine: false });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  // Clicou antes de a consulta inicial voltar: a resposta atrasada não desfaz o clique.
  const touched = useRef(false);

  useEffect(() => {
    if (!signedIn) return;
    let alive = true;
    fetch(`/api/listas/${id}/curtir`)
      .then((r) => (r.ok ? (r.json() as Promise<{ liked: boolean; mine: boolean }>) : null))
      .then((v) => v && alive && setState((s) => ({ ...s, liked: touched.current ? s.liked : v.liked, mine: v.mine })))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [id, signedIn]);

  async function like() {
    if (!signedIn) {
      if (conta.status === "anon" && conta.providers[0]) void signInWith(conta.providers[0]);
      return;
    }
    touched.current = true;
    setBusy(true);
    try {
      const r = await fetch(`/api/listas/${id}/curtir`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ on: !state.liked }) });
      if (r.ok) {
        const v = (await r.json()) as { likes: number; liked: boolean };
        setState((s) => ({ ...s, ...v }));
      }
    } finally {
      setBusy(false);
    }
  }

  function saveAll() {
    const list = listStore.get() ?? {};
    const fresh = games.filter((g) => !(g.slug in list));
    for (const g of fresh) saveToList(g, "quero");
    setMessage(fresh.length === 0 ? "Todos esses jogos já estão na sua lista." : fresh.length === 1 ? "1 jogo salvo em Quero jogar." : `${fresh.length} jogos salvos em Quero jogar.`);
  }

  async function report() {
    if (!window.confirm("Denunciar esta lista por conteúdo ofensivo ou que não tem a ver com jogos?")) return;
    const r = await fetch(`/api/listas/${id}/denunciar`, { method: "POST" });
    setMessage(r.ok ? "Denúncia enviada. Obrigado!" : "Não foi possível denunciar agora.");
  }

  async function remove() {
    if (!window.confirm(`Excluir a lista "${title}"? Não dá para desfazer.`)) return;
    const r = await fetch(`/api/listas/${id}`, { method: "DELETE" });
    if (r.ok) router.push("/listas");
    else setMessage("Não foi possível excluir agora.");
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {state.mine ? (
        <span className="text-sm text-zinc-400">♥ {state.likes === 1 ? "1 curtida" : `${state.likes} curtidas`}</span>
      ) : (
        <button type="button" onClick={() => void like()} disabled={busy} aria-pressed={state.liked} className={`${BTN} ${state.liked ? "border-rose-300/60 bg-rose-500/15 text-rose-100" : ""}`}>
          <span aria-hidden="true">{state.liked ? "♥" : "♡"}</span>
          {signedIn ? (state.liked ? "Curtida" : "Curtir") : "Entrar para curtir"}
          <span className="tabular-nums text-zinc-400">{state.likes}</span>
        </button>
      )}
      <ShareButton title={title} />
      <button type="button" onClick={saveAll} className={BTN}>
        Salvar estes jogos na Minha lista
      </button>
      {state.mine && (
        <>
          <Link href={`/listas/${id}/editar`} className={BTN}>
            Editar
          </Link>
          <button type="button" onClick={() => void remove()} className={`${BTN} hover:border-rose-300/60 hover:text-rose-100`}>
            Excluir
          </button>
        </>
      )}
      {signedIn && !state.mine && (
        <button type="button" onClick={() => void report()} className="text-xs text-zinc-500 underline-offset-2 hover:text-zinc-300 hover:underline">
          Denunciar
        </button>
      )}
      <p role="status" className="w-full text-sm text-emerald-300 empty:hidden">
        {message}
      </p>
    </div>
  );
}
