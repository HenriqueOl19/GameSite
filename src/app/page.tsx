import { GameRow } from "@/components/GameRow";
import { Hero } from "@/components/Hero";
import { getHomeData } from "@/lib/catalog/home";

export const revalidate = 21600;

export default async function Home() {
  const data = await getHomeData();

  return (
    <>
      {data.error && (
        <p className="mt-10 rounded-md bg-zinc-900 p-4 text-center text-zinc-300">
          Não foi possível carregar os jogos agora. Tente de novo em alguns minutos.
        </p>
      )}
      {data.hero && <Hero game={data.hero} />}
      <GameRow title="Em alta agora" games={data.trending} />
      {data.styleRows.map(({ style, games }) => (
        <GameRow key={style.slug} title={`Em alta em ${style.name}`} games={games} />
      ))}
      <GameRow title="Sempre populares" games={data.evergreen} />
    </>
  );
}
