import { GameRow } from "@/components/GameRow";
import { Hero } from "@/components/Hero";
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
      {data.heroes[0] && <Hero game={data.heroes[0]} />}
      <GameRow title="Top 10 em alta" games={data.top10} ranked />
      {data.styleRows.map(({ style, games }) => (
        <GameRow key={style.slug} title={`Em alta em ${style.name}`} games={games} />
      ))}
      <GameRow title="Sempre populares" games={data.evergreen} />
    </>
  );
}
