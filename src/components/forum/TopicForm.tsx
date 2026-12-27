"use client";

import { useId, useState, type FormEvent } from "react";
import type { TopicValues } from "@/lib/browser/forum";
import { FORUM_TAGS, FORUM_TAG_LABEL, type ForumTag } from "@/lib/forum/tags";

const field = "w-full rounded-xl border border-white/10 bg-zinc-900/80 p-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-cyan-400/60 focus:outline-none";
const label = "mb-1.5 block text-sm font-semibold text-white";

/** Criar ou editar um tópico. onSubmit devolve a mensagem de erro, ou null. */
export function TopicForm({ initial, onSubmit, onCancel }: { initial?: TopicValues; onSubmit: (v: TopicValues) => Promise<string | null>; onCancel?: () => void }) {
  const id = useId();
  const [tag, setTag] = useState<ForumTag>(initial?.tag ?? "dicas");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [spoiler, setSpoiler] = useState(initial?.spoiler ?? false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const problem = await onSubmit({ tag, title, body, spoiler });
    setBusy(false);
    if (problem) setError(problem);
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div>
        <label htmlFor={`${id}-tag`} className={label}>
          Etiqueta
        </label>
        <select id={`${id}-tag`} value={tag} onChange={(e) => setTag(e.target.value as ForumTag)} className={field}>
          {FORUM_TAGS.map((t) => (
            <option key={t} value={t}>
              {FORUM_TAG_LABEL[t]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-title`} className={label}>
          Título
        </label>
        <input id={`${id}-title`} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className={field} aria-describedby={`${id}-hint`} />
        <p id={`${id}-hint`} className="mt-1 text-xs text-zinc-500">
          Não coloque spoiler no título.
        </p>
      </div>
      <div>
        <label htmlFor={`${id}-body`} className={label}>
          Texto
        </label>
        <textarea id={`${id}-body`} value={body} onChange={(e) => setBody(e.target.value)} maxLength={5000} rows={6} className={field} />
        <p className="mt-1 text-right text-xs text-zinc-500">{Array.from(body).length}/5000</p>
      </div>
      <label className="flex items-center gap-2 text-sm text-zinc-200">
        <input type="checkbox" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} className="h-4 w-4 accent-violet-500" />
        Contém spoiler
      </label>
      {error && (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className="bg-brand-gradient rounded-full px-5 py-2 text-sm font-bold text-zinc-950 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-cyan-300">
          {busy ? "Verificando…" : initial ? "Salvar" : "Publicar tópico"}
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
