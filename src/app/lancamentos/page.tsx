import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { GameCard } from "@/components/GameCard";
import { PlatformFilter } from "@/components/PlatformFilter";
import { getAcabaramDeSair, getEmBreve } from "@/lib/catalog/catalog";
import { releasePhrase } from "@/lib/catalog/detalhes";
import { resolvePlatforms } from "@/lib/plataformas/consoles";
import { getMyConsoles } from "@/lib/plataformas/consolesServidor";
import type { GameSummary } from "@/lib/catalog/types";

export const revalidate = 21600;
export const metadata: Metadata = {
  title: "Lançamentos — SavePoint",
  description: "Os jogos que acabaram de sair e os que chegam em breve, para PC, PlayStation, Xbox e Nintendo.",
  alternates: { canonical: "/lancamentos" },
};

type Item = { game: GameSummary; subtitle?: string; badge?: string };

function Section({ id, title, hint, items }: { id: string; title: string; hint: string; items: Item[] | null }) {
  let body: ReactNode;
  if (items === null) body = <p className="rounded-xl bg-zinc-900 p-4 text-zinc-300">Não foi possível carregar agora.</p>;
  else if (items.length === 0) body = <p className="text-zinc-400">Nenhum jogo por aqui agora.</p>;
  else
    body = (
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
        {items.map(({ game, subtitle, badge }) => (
          <li key={game.id}>
            <GameCard game={game} subtitle={subtitle} badge={badge} />
          </li>
        ))}
      </ul>
    );
  return (
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="tab">
        {title}
      </h2>
      <p className="mb-4 mt-1 text-sm text-zinc-400">{hint}</p>
      {body}
    </section>
  );
}

type Props = { searchParams: Promise<{ plataforma?: string | string[] }> };

export default async function LancamentosPage({ searchParams }: Props) {
  const mine = await getMyConsoles();
  const { families, active } = resolvePlatforms((await searchParams).plataforma, mine);
  const now = new Date();
  const [recent, upcoming] = await Promise.allSettled([
    getAcabaramDeSair(undefined, undefined, families),
    getEmBreve(undefined, undefined, families),
  ]);
  const recentItems = recent.status === "fulfilled" ? recent.value.map((game) => ({ game })) : null;
  const upcomingItems =
    upcoming.status === "fulfilled"
      ? upcoming.value.map(({ release, ...game }) => {
          const phrase = releasePhrase(release, now);
          // Data curta (sem "Lança em"/"Previsto para") e a contagem num selo sobre a capa: cabe no celular.
          const subtitle = phrase.text.replace(/^(Lança em|Lançado em|Previsto para o|Previsto para) /, "");
          return { game, subtitle, badge: phrase.countdown ?? undefined };
        })
      : null;

  return (
    <div className="pt-8">
      <header className="relative">
        <h1 className="font-menu text-4xl font-semibold text-white">Lançamentos</h1>
        <p className="mt-2 max-w-2xl text-zinc-400">O que acabou de chegar e o que vem por aí nos próximos meses.</p>
        <Link
          href="/lancamentos/calendario"
          className="mt-4 inline-flex items-center pixel-corners border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-white hover:border-white/30 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300"
        >
          Ver calendário de lançamentos
        </Link>
      </header>
      <PlatformFilter basePath="/lancamentos" active={active} mine={mine} />
      <Section id="acabaram-de-sair" title="Acabaram de sair" hint="Lançados nos últimos 30 dias, dos mais jogados para os menos." items={recentItems} />
      <Section id="em-breve" title="Em breve" hint="Os mais aguardados dos próximos 6 meses." items={upcomingItems} />
    </div>
  );
}
