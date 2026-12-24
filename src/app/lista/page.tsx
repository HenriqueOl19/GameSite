import type { Metadata } from "next";
import Link from "next/link";
import { GameCard } from "@/components/GameCard";
import { ImportListButtons } from "@/components/ImportListButtons";
import { getJogosPorSlugs } from "@/lib/catalog/catalog";
import { decodeListLink, type SharedStatus } from "@/lib/catalog/listaLink";
import type { GameSummary } from "@/lib/catalog/types";

export const metadata: Metadata = { title: "Lista compartilhada — SavePoint", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const GROUPS: { status: SharedStatus; label: string }[] = [
  { status: "quero", label: "Quero jogar" },
  { status: "jogando", label: "Jogando" },
  { status: "desejo", label: "Lista de desejos" },
  { status: "zerei", label: "Zerei" },
];

function Message({ text }: { text: string }) {
  return (
    <div className="mt-8 rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-8 text-center">
      <p className="text-zinc-300">{text}</p>
      <Link
        href="/minha-lista"
        className="bg-brand-gradient mt-4 inline-block rounded-full px-5 py-2 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
      >
        Ir para a Minha lista
      </Link>
    </div>
  );
}

/** Lista de outra pessoa, vinda de um link: dá para ver e trazer para a sua lista. */
export default async function SharedListPage({ searchParams }: Props) {
  const raw = (await searchParams).l;
  const items = typeof raw === "string" ? decodeListLink(raw) : null;
  const title = <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">Lista compartilhada</h1>;
  if (!items) {
    return (
      <div className="pt-8">
        {title}
        <Message text="Este link de lista não é válido." />
      </div>
    );
  }

  let games: GameSummary[];
  try {
    games = await getJogosPorSlugs(items.map((i) => i.slug));
  } catch {
    return (
      <div className="pt-8">
        {title}
        <Message text="Não foi possível carregar a lista agora." />
      </div>
    );
  }
  const status = new Map(items.map((i) => [i.slug, i.status]));
  const shared = games.map((g) => ({ ...g, status: status.get(g.slug)! }));

  return (
    <div className="pt-8">
      {title}
      <p className="mt-2 text-zinc-400">
        Alguém compartilhou esta lista com você: {shared.length} {shared.length === 1 ? "jogo" : "jogos"}.
      </p>
      {shared.length > 0 && <ImportListButtons items={shared} />}
      {GROUPS.map(({ status: s, label }) => {
        const group = shared.filter((g) => g.status === s);
        if (group.length === 0) return null;
        const id = `grupo-${s}`;
        return (
          <section key={s} aria-labelledby={id} className="mt-10">
            <h2 id={id} className="mb-4 flex items-center gap-3 font-display text-lg font-bold text-white sm:text-xl">
              <span aria-hidden="true" className="bg-brand-gradient h-5 w-1 rounded-full" />
              {label} ({group.length})
            </h2>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
              {group.map((g) => (
                <li key={g.slug}>
                  <GameCard game={g} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
