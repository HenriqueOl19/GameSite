"use client";

import { useId, useState, type FormEvent } from "react";

/** Responder ou editar uma resposta. onSubmit devolve a mensagem de erro, ou null (aí limpa o campo, se for nova). */
export function ReplyForm({ initial, onSubmit, onCancel }: { initial?: { body: string; spoiler: boolean }; onSubmit: (body: string, spoiler: boolean) => Promise<string | null>; onCancel?: () => void }) {
  const id = useId();
  const [body, setBody] = useState(initial?.body ?? "");
  const [spoiler, setSpoiler] = useState(initial?.spoiler ?? false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const problem = await onSubmit(body, spoiler);
    setBusy(false);
    if (problem) return setError(problem);
    if (!initial) {
      setBody("");
      setSpoiler(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <label htmlFor={`${id}-body`} className="block text-sm font-semibold text-white">
        {initial ? "Editar resposta" : "Sua resposta"}
      </label>
      <textarea
        id={`${id}-body`}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={2000}
        rows={initial ? 4 : 3}
        className="w-full rounded-xl border border-white/10 bg-zinc-900/80 p-3 text-sm text-zinc-100 focus:border-cyan-400/60 focus:outline-none"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-zinc-200">
          <input type="checkbox" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} className="h-4 w-4 accent-violet-500" />
          Contém spoiler
        </label>
        <span className="text-xs text-zinc-500">{Array.from(body).length}/2000</span>
      </div>
      {error && (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className="bg-brand-gradient rounded-full px-5 py-2 text-sm font-bold text-zinc-950 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-cyan-300">
          {busy ? "Verificando…" : initial ? "Salvar" : "Responder"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-full border border-white/15 px-4 py-2 text-sm text-zinc-200 hover:bg-white/10">
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
