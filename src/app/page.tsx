import { GameRow } from "@/components/GameRow";
import { HeroCarousel } from "@/components/HeroCarousel";
import { RecentlyViewedRow } from "@/components/RecentlyViewedRow";
import { SurpriseLink } from "@/components/SurpriseLink";
import { getHomeData } from "@/lib/catalog/home";

export const revalidate = 21600;

export default async function Home() {
  const data = await getHomeData();
  // Sem o ranking principal, falhar de propósito: o cache (ISR) continua servindo a última
  // versão boa da página, e sem nenhuma versão a página de erro (app/error.tsx) aparece.
  if (data.error) {
    throw new Error("Não foi possível carregar o ranking em alta do IGDB");
  }

  return (
    <>
      <h1 className="sr-only">Jogos em alta agora</h1>
      <HeroCarousel games={data.heroes} />
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
        <p className="text-sm text-zinc-300">Sem ideia do que jogar? A gente sorteia um jogo bem avaliado.</p>
        <SurpriseLink />
      </div>
      <RecentlyViewedRow />
      <GameRow title="Top 10 em alta" games={data.top10} ranked />
      {data.styleRows.map(({ style, games }) => (
        <GameRow key={style.slug} title={`Em alta em ${style.name}`} games={games} />
      ))}
      <GameRow title="Sempre populares" games={data.evergreen} />
    </>
  );
}
