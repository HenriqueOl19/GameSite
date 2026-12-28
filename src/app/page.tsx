import type { Metadata } from "next";
import { GameRow } from "@/components/GameRow";
import { ComecarRedirect } from "@/components/comecar/ComecarRedirect";
import { ParaVoceRow } from "@/components/comecar/ParaVoceRow";
import { RecentlyViewedRow } from "@/components/RecentlyViewedRow";
import { MyPlatformRows } from "@/components/plataformas/MyPlatformRows";
import { PlatformPrompt } from "@/components/plataformas/PlatformPrompt";
import { ContinueNote } from "@/components/revista/ContinueNote";
import {
  DailyBox,
  DealsTable,
  GameOfWeek,
  Masthead,
  MatchBox,
  TrendingList,
  UpcomingList,
  WeeklyList,
  type GameOfWeekData,
} from "@/components/revista/HomeMagazine";
import { getEmBreve, getJogo, type UpcomingGame } from "@/lib/catalog/catalog";
import { pickGameOfWeek, weeklyEdition } from "@/lib/catalog/edicao";
import { getHomeData } from "@/lib/catalog/home";
import type { GameSummary } from "@/lib/catalog/types";
import { weeklyFinished, type WeeklyFinished } from "@/lib/comunidade/semana";
import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";
import { getPromocoes } from "@/lib/precos/promocoes";
import { filterDeals } from "@/lib/precos/promocoesFiltro";
import { traduzirResumo } from "@/lib/translate/deepl";

/** O título e a descrição vêm do layout; aqui só o endereço principal. */
export const metadata: Metadata = { alternates: { canonical: "/" } };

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

/** O destaque: a ficha do jogo escolhido (resumo em português, imagem larga, tempo para zerar). */
async function loadGameOfWeek(game: GameSummary | null): Promise<GameOfWeekData | null> {
  if (!game) return null;
  try {
    const detail = await getJogo(game.slug);
    const summary = detail?.summary ? await traduzirResumo(detail.summary) : null;
    return {
      game,
      summary: summary?.text ?? null,
      translated: summary?.translated ?? false,
      imageUrl: detail?.heroUrl ?? detail?.screenshots[0] ?? game.coverUrl,
      timeToBeat: detail?.timeToBeat ?? null,
    };
  } catch {
    return { game, summary: null, translated: false, imageUrl: game.coverUrl, timeToBeat: null };
  }
}

async function loadUpcoming(now: Date): Promise<UpcomingGame[]> {
  try {
    return (await getEmBreve(5, now)).slice(0, 5);
  } catch {
    return [];
  }
}

export const revalidate = 21600;

export default async function Home() {
  const [data, weekly] = await Promise.all([getHomeData(), loadWeekly()]);
  // Sem o ranking principal, falhar de propósito: o cache (ISR) continua servindo a última
  // versão boa da página, e sem nenhuma versão a página de erro (app/error.tsx) aparece.
  if (data.error) {
    throw new Error("Não foi possível carregar o ranking em alta do IGDB");
  }

  const now = new Date();
  const [featured, deals, upcoming] = await Promise.all([
    loadGameOfWeek(pickGameOfWeek(data.top10)),
    getPromocoes().then((all) => filterDeals(all, null, "desconto").slice(0, 6)),
    loadUpcoming(now),
  ]);

  return (
    <>
      <ComecarRedirect />
      <h1 className="sr-only">Jogos em alta agora</h1>
      <Masthead edition={weeklyEdition(now)} />
      <div className="mt-7 grid gap-10 lg:grid-cols-[7fr_5fr] lg:gap-11">
        <div>{featured && <GameOfWeek data={featured} />}</div>
        <div>
          <ContinueNote />
          <TrendingList games={data.top10.slice(0, 8)} />
        </div>
      </div>
      <div className="mt-12 grid gap-10 lg:grid-cols-[7fr_5fr] lg:gap-11">
        {deals.length > 0 ? <DealsTable deals={deals} /> : <div />}
        <DailyBox />
      </div>
      <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-11">
        {upcoming.length > 0 && <UpcomingList games={upcoming} now={now} />}
        {weekly.length > 0 && <WeeklyList items={weekly.slice(0, 5)} />}
        <MatchBox />
      </div>
      <PlatformPrompt />
      <ParaVoceRow />
      <RecentlyViewedRow />
      <MyPlatformRows />
      <GameRow title="Curtinhos e bem avaliados" games={data.short} />
      <GameRow title="Para jogar com amigos" games={data.friends} />
    </>
  );
}
