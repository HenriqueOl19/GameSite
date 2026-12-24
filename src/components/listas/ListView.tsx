import Link from "next/link";
import type { ReactNode } from "react";
import type { ListDetail } from "@/lib/listas/dados";
import { GameCard } from "../GameCard";

const games = (n: number) => (n === 1 ? "1 jogo" : `${n} jogos`);
const date = (ms: number) => new Date(ms).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });

/** A lista inteira (serve no servidor e no navegador). */
export function ListView({ list, actions }: { list: ListDetail; actions?: ReactNode }) {
  return (
    <article className="pt-8">
      <Link href="/listas" className="text-sm text-zinc-400 hover:text-white">
        ← Listas da comunidade
      </Link>
      <header className="mt-3 max-w-3xl">
        <h1 className="font-display text-3xl font-bold leading-tight text-white sm:text-4xl">{list.title}</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Por{" "}
          <Link href={`/u/${list.authorHandle}`} className="font-semibold text-zinc-200 hover:text-white hover:underline">
            {list.author}
          </Link>{" "}
          · {games(list.gameCount)} · atualizada em {date(list.updatedAt)}
          {!list.isPublic && <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 text-xs text-zinc-300">Só eu</span>}
        </p>
        {list.hidden && (
          <p className="mt-3 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-100">
            Esta lista foi escondida por denúncias e só você a vê. A equipe vai revisar.
          </p>
        )}
        {list.description && <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-zinc-200">{list.description}</p>}
      </header>
      {actions && <div className="mt-5">{actions}</div>}
      <ol className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
        {list.items.map((it, i) => (
          <li key={it.game.slug}>
            <GameCard game={it.game} badge={list.numbered ? `${i + 1}º` : undefined} />
            {it.note && <p className="mt-2 text-sm leading-snug text-zinc-300">{it.note}</p>}
          </li>
        ))}
      </ol>
    </article>
  );
}
