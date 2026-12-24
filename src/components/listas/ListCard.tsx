import Image from "next/image";
import Link from "next/link";
import type { ListSummary } from "@/lib/listas/dados";
import { listPath } from "@/lib/listas/slug";

const games = (n: number) => (n === 1 ? "1 jogo" : `${n} jogos`);

/** Card da lista: mosaico de até 4 capas, título, autor, jogos e curtidas. */
export function ListCard({ list, showPrivacy = false }: { list: ListSummary; showPrivacy?: boolean }) {
  const covers = [...list.covers.slice(0, 4)];
  while (covers.length < 4) covers.push(null);
  return (
    <Link
      href={listPath(list.id, list.title)}
      className="group block rounded-2xl border border-white/10 bg-white/[0.03] p-3 transition hover:border-violet-400/50 hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
    >
      <div aria-hidden="true" className="grid grid-cols-4 gap-1 overflow-hidden rounded-xl">
        {covers.map((c, i) => (
          <div key={i} className="relative aspect-[3/4] bg-gradient-to-br from-violet-900/40 to-zinc-900">
            {c && <Image src={c} alt="" fill sizes="80px" className="object-cover" />}
          </div>
        ))}
      </div>
      <h3 className="mt-3 line-clamp-2 font-display text-base font-bold text-white group-hover:text-violet-100">{list.title}</h3>
      <p className="mt-1 text-xs text-zinc-400">
        {list.author} · {games(list.gameCount)} · <span aria-label={`${list.likes} curtidas`}>♥ {list.likes}</span>
        {showPrivacy && !list.isPublic && <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-zinc-300">Só eu</span>}
        {showPrivacy && list.hidden && <span className="ml-2 rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] text-rose-200">Escondida por denúncias</span>}
      </p>
    </Link>
  );
}
