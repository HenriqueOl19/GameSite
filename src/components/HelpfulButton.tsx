"use client";

import { useState } from "react";
import { toggleHelpful } from "@/lib/browser/comunidade";

const BTN = "inline-flex items-center gap-1.5 pixel-corners border px-3 py-1 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-cyan-300 disabled:opacity-60";

/** "👍 Útil · N". Só conectado e em texto de outra pessoa vira botão; senão mostra só o número (e nada com zero). */
export function HelpfulButton({ kind, id, count, voted, canVote }: { kind: "review" | "reply"; id: number; count: number; voted: boolean; canVote: boolean }) {
  const [state, setState] = useState({ count, voted });
  const [from, setFrom] = useState({ count, voted });
  const [busy, setBusy] = useState(false);
  // Dados novos vindos de fora (a lista recarregou): passam a valer.
  if (from.count !== count || from.voted !== voted) {
    setFrom({ count, voted });
    setState({ count, voted });
  }

  if (!canVote) {
    if (state.count === 0) return null;
    return (
      <span className="text-xs text-zinc-500">
        <span aria-hidden="true">👍</span> {state.count === 1 ? "1 pessoa achou útil" : `${state.count} pessoas acharam útil`}
      </span>
    );
  }

  const click = async () => {
    setBusy(true);
    try {
      const next = await toggleHelpful(kind, id, !state.voted);
      if (next) setState(next);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      aria-pressed={state.voted}
      disabled={busy}
      onClick={() => void click()}
      className={`${BTN} ${state.voted ? "border-cyan-300/60 bg-cyan-400/15 text-cyan-100" : "border-white/15 text-zinc-300 hover:bg-white/10"}`}
    >
      <span aria-hidden="true">👍</span>
      Útil
      {state.count > 0 && <span className="tabular-nums">· {state.count}</span>}
    </button>
  );
}
