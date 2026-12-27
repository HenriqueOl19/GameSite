import type { Metadata } from "next";
import Link from "next/link";
import { ListCard } from "@/components/listas/ListCard";
import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";
import { browseLists, type ListSummary } from "@/lib/listas/dados";

export const metadata: Metadata = {
  title: "Listas da comunidade: melhores jogos escolhidos por jogadores — SavePoint",
  description: "Listas de jogos feitas por jogadores: co-op no sofá, jogos curtos, metroidvanias, para jogar com amigos e muito mais. Crie a sua.",
};

type Props = { searchParams: Promise<{ aba?: string; pagina?: string }> };

const TABS = [
  { key: "alta", label: "Em alta" },
  { key: "novas", label: "Novas" },
] as const;

export default async function ListasPage({ searchParams }: Props) {
  const sp = await searchParams;
  const tab = sp.aba === "novas" ? "novas" : "alta";
  const page = Math.max(1, Math.min(50, Math.floor(Number(sp.pagina)) || 1));
  const db = getPool();
  let data: { lists: ListSummary[]; hasMore: boolean } | null = null;
  try {
    data = db ? await browseLists(db as unknown as Db, { tab, page }) : null;
  } catch {
    data = null;
  }
  const href = (t: string, p = 1) => {
    const qs = new URLSearchParams({ ...(t === "novas" ? { aba: t } : {}), ...(p > 1 ? { pagina: String(p) } : {}) }).toString();
    return qs ? `/listas?${qs}` : "/listas";
  };

  return (
    <div className="pt-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">Listas da comunidade</h1>
          <p className="mt-2 text-zinc-400">Seleções de jogos feitas por quem joga: para começar um gênero, jogar com amigos, matar uma tarde. Curta as boas e monte a sua.</p>
        </div>
        <Link href="/listas/nova" className="bg-brand-gradient rounded-full px-5 py-2.5 text-sm font-bold text-zinc-950 shadow-lg shadow-violet-900/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
          Criar lista
        </Link>
      </div>
      <nav aria-label="Ordem das listas" className="mt-8 flex gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={href(t.key)}
            aria-current={tab === t.key ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-cyan-300 ${tab === t.key ? "bg-white text-zinc-950" : "border border-white/15 text-zinc-300 hover:bg-white/5"}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {data === null ? (
        <p className="mt-8 rounded-2xl border border-white/10 p-8 text-center text-zinc-400">As listas estão indisponíveis agora. Tente de novo em instantes.</p>
      ) : data.lists.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-white/15 p-8 text-center">
          <p className="text-zinc-300">{page > 1 ? "Não há mais listas." : "Ainda não há listas por aqui. Que tal criar a primeira?"}</p>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.lists.map((l) => (
            <li key={l.id}>
              <ListCard list={l} />
            </li>
          ))}
        </ul>
      )}
      {data && (page > 1 || data.hasMore) && (
        <nav aria-label="Páginas" className="mt-8 flex justify-center gap-3 text-sm">
          {page > 1 && (
            <Link href={href(tab, page - 1)} className="rounded-full border border-white/15 px-4 py-2 text-zinc-200 hover:bg-white/5">
              ← Anteriores
            </Link>
          )}
          {data.hasMore && (
            <Link href={href(tab, page + 1)} className="rounded-full border border-white/15 px-4 py-2 text-zinc-200 hover:bg-white/5">
              Mais listas →
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
