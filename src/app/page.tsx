import { GameRow } from "@/components/GameRow";
import { HeroCarousel } from "@/components/HeroCarousel";
import { PauseScreen } from "@/components/PauseScreen";
import { RecentlyViewedRow } from "@/components/RecentlyViewedRow";
import { SurprisePicker } from "@/components/SurprisePicker";
import { MatchPromo } from "@/components/match/MatchPromo";
import { DailyPromo } from "@/components/desafio/DailyPromo";
import { MyPlatformRows } from "@/components/plataformas/MyPlatformRows";
import { PlatformPrompt } from "@/components/plataformas/PlatformPrompt";
import { getHomeData } from "@/lib/catalog/home";
import { weeklyFinished, type WeeklyFinished } from "@/lib/comunidade/semana";
import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";

/** Abaixo disso a fileira fica vazia demais para valer a pena. */
const MIN_WEEKLY = 3;

async function loadWeekly(): Promise<WeeklyFinished[]> {
  const db = getPool();
  if (!db) return [];
  try {
    const rows = await weeklyFinished(db as unknown as Db, Date.now());
    return rows.length >= MIN_WEEKLY ? rows : [];
  } catch {
    return [];
  }
}

const finishedCaption = (n: number) => (n === 1 ? "1 pessoa zerou" : `${n} pessoas zeraram`);

export const revalidate = 21600;

export default async function Home() {
  const [data, weekly] = await Promise.all([getHomeData(), loadWeekly()]);
  // Sem o ranking principal, falhar de propósito: o cache (ISR) continua servindo a última
  // versão boa da página, e sem nenhuma versão a página de erro (app/error.tsx) aparece.
  if (data.error) {
    throw new Error("Não foi possível carregar o ranking em alta do IGDB");
  }

  return (
    <>
      <h1 className="sr-only">Jogos em alta agora</h1>
      <PauseScreen />
      <HeroCarousel games={data.heroes} />
      <PlatformPrompt />
      <MatchPromo />
      <DailyPromo />
      <SurprisePicker />
      <RecentlyViewedRow />
      <MyPlatformRows />
      <GameRow title="Top 10 em alta" games={data.top10} ranked />
      <GameRow
        title="Mais zerados da semana no SavePoint"
        games={weekly.map((w) => w.game)}
        captions={weekly.map((w) => finishedCaption(w.count))}
      />
      {data.styleRows.map(({ style, games }) => (
        <GameRow key={style.slug} title={`Em alta em ${style.name}`} games={games} />
      ))}
      <GameRow title="Para jogar com amigos" games={data.friends} />
      <GameRow title="Curtinhos e bem avaliados" games={data.short} />
      <GameRow title="Sempre populares" games={data.evergreen} />
    </>
  );
}
