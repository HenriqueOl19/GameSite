import Image from "next/image";
import Link from "next/link";
import type { UpcomingGame } from "@/lib/catalog/catalog";
import { releasePhrase } from "@/lib/catalog/detalhes";
import type { Edition } from "@/lib/catalog/edicao";
import { formatHours } from "@/lib/catalog/ficha";
import type { GameSummary, TimeToBeat } from "@/lib/catalog/types";
import type { WeeklyFinished } from "@/lib/comunidade/semana";
import { formatBRL } from "@/lib/precos/formato";
import type { StorePrice } from "@/lib/precos/types";
import { SaveToListButton } from "../SaveToListButton";

const MORE = "text-sm font-bold text-cyan-400 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-cyan-300";
/** Linha de lista de revista: o cursor ▶ pisca ao passar o mouse ou no foco. */
const ROW =
  "group/row relative grid items-baseline gap-3 py-2.5 pl-6 pr-2 text-zinc-100 transition-colors hover:bg-zinc-800/70 focus-visible:bg-zinc-800/70 focus-visible:outline-none";
const ROW_CURSOR =
  "absolute left-1.5 top-1/2 -translate-y-1/2 text-[9px] text-cyan-400 opacity-0 before:content-['▶'] group-hover/row:animate-cursor group-hover/row:opacity-100 group-focus-visible/row:opacity-100";

function RowCursor() {
  return <span aria-hidden="true" className={ROW_CURSOR} />;
}

/** Linha da edição: número da semana e datas. */
export function Masthead({ edition }: { edition: Edition }) {
  return (
    <div className="mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b-[3px] border-cyan-400 pb-3">
      <span className="font-bold text-cyan-400">Edição {edition.number}</span>
      <span className="text-zinc-300">{edition.label}</span>
    </div>
  );
}

export type GameOfWeekData = {
  game: GameSummary;
  summary: string | null;
  translated: boolean;
  imageUrl: string | null;
  timeToBeat: TimeToBeat | null;
};

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <span>
      <strong className="text-xl text-white">{value}</strong> <span className="text-zinc-400">{label}</span>
    </span>
  );
}

/** O destaque da edição, escolhido sozinho: a maior nota entre os em alta. */
export function GameOfWeek({ data }: { data: GameOfWeekData }) {
  const { game } = data;
  const main = data.timeToBeat?.normally ?? data.timeToBeat?.hastily ?? null;
  return (
    <section aria-label="Jogo da semana">
      <p className="tab">Jogo da semana</p>
      <Link href={`/jogo/${game.slug}`} tabIndex={-1} aria-hidden="true" className="group/img mt-3 block aspect-[16/8] overflow-hidden border-[3px] border-zinc-950 bg-zinc-900">
        {data.imageUrl && (
          <Image
            src={data.imageUrl}
            alt=""
            width={960}
            height={480}
            sizes="(max-width: 1024px) 100vw, 760px"
            preload
            fetchPriority="high"
            className="h-full w-full object-cover transition-transform duration-500 group-hover/img:scale-[1.03] motion-reduce:transition-none"
          />
        )}
      </Link>
      <h2 className="font-menu mt-5 text-3xl font-semibold leading-tight text-white sm:text-5xl">{game.name}</h2>
      {data.summary && <p className="mt-3 line-clamp-4 max-w-2xl text-lg leading-relaxed text-zinc-200">{data.summary}</p>}
      <p className="mt-2 text-sm italic text-zinc-400">
        Escolhido sozinho: a maior nota entre os jogos em alta desta semana.
        {data.summary && !data.translated && " Resumo original em inglês."}
      </p>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
        {game.rating !== null && <Stat value={String(Math.round(game.rating))} label="de nota" />}
        {main !== null && <Stat value={formatHours(main)} label="para zerar a história" />}
        {game.year !== null && <Stat value={String(game.year)} label="ano de lançamento" />}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Link
          href={`/jogo/${game.slug}`}
          className="bg-brand-gradient pixel-corners px-5 py-2.5 text-sm font-bold text-zinc-950 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
        >
          Ver o jogo
        </Link>
        <SaveToListButton game={game} />
      </div>
    </section>
  );
}

/** Em alta como ranking de revista: posição, nome e nota, sem capas. */
export function TrendingList({ games }: { games: GameSummary[] }) {
  return (
    <section aria-labelledby="revista-em-alta" className="mt-8">
      <div className="flex items-baseline justify-between">
        <h2 id="revista-em-alta" className="tab">
          Em alta agora
        </h2>
        <Link href="/em-alta" className={MORE}>
          Ver todos
        </Link>
      </div>
      <ol className="mt-2 divide-y-2 divide-zinc-800">
        {games.map((g, i) => (
          <li key={g.id}>
            <Link href={`/jogo/${g.slug}`} className={`${ROW} grid-cols-[2.25rem_1fr_auto]`}>
              <RowCursor />
              <span className={`font-bold leading-none ${i < 3 ? "text-3xl text-cyan-400" : "text-2xl text-zinc-400"}`}>{i + 1}</span>
              <span className={i < 3 ? "font-bold" : ""}>{g.name}</span>
              <span className="font-bold">{g.rating === null ? "" : Math.round(g.rating)}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

export type DealRow = { game: GameSummary; best: StorePrice };

/** Promoções em tabela, como nas revistas: jogo, loja, desconto e preço. */
export function DealsTable({ deals }: { deals: DealRow[] }) {
  return (
    <section aria-labelledby="revista-promocoes">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="revista-promocoes" className="tab">
          Promoções que valem a pena
        </h2>
        <Link href="/promocoes" className={MORE}>
          Todas as promoções
        </Link>
      </div>
      <table className="mt-2 w-full border-collapse text-[15px]">
        <thead>
          <tr className="text-left text-xs text-zinc-400">
            <th className="px-2 py-1.5 font-normal">Jogo</th>
            <th className="hidden px-2 py-1.5 font-normal sm:table-cell">Loja</th>
            <th className="px-2 py-1.5 text-right font-normal">Desconto</th>
            <th className="px-2 py-1.5 text-right font-normal">Preço</th>
          </tr>
        </thead>
        <tbody>
          {deals.map(({ game, best }) => (
            <tr key={game.id} className="border-t-2 border-zinc-800 hover:bg-zinc-800/70">
              <td className="px-2 py-2">
                <Link href={`/jogo/${game.slug}`} className="font-bold text-white hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-cyan-300">
                  {game.name}
                </Link>
                <span className="block text-xs text-zinc-400 sm:hidden">{best.label}</span>
              </td>
              <td className="hidden px-2 py-2 text-zinc-300 sm:table-cell">{best.label}</td>
              <td className="px-2 py-2 text-right font-bold text-emerald-300">{best.discountPercent}%</td>
              <td className="px-2 py-2 text-right font-bold text-white">{best.free ? "Grátis" : formatBRL(best.final)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/** O desafio diário, sem mostrar a capa (é segredo até a pessoa jogar). */
export function DailyBox() {
  const tiles = ["bg-cyan-400", "bg-violet-500", "bg-zinc-700", "bg-violet-400", "bg-cyan-300", "bg-zinc-800", "bg-zinc-600", "bg-cyan-500", "bg-violet-600"];
  return (
    <section aria-labelledby="revista-desafio">
      <h2 id="revista-desafio" className="tab">
        Desafio do dia
      </h2>
      <div className="mt-3 flex gap-4">
        <span aria-hidden="true" className="grid h-32 w-24 shrink-0 grid-cols-3 border-[3px] border-zinc-950">
          {tiles.map((c, i) => (
            <span key={i} className={c} />
          ))}
        </span>
        <div>
          <p className="font-menu text-2xl font-semibold leading-tight text-white">Que jogo é esse?</p>
          <p className="mt-1 text-[15px] text-zinc-300">Uma capa por dia, a mesma para todo mundo. A imagem fica mais nítida a cada erro.</p>
          <Link
            href="/desafio"
            className="pixel-corners mt-3 inline-block bg-zinc-800 px-4 py-2 text-sm font-bold text-white hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            Jogar o de hoje
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Lançamentos que vêm aí, em lista de texto. */
export function UpcomingList({ games, now }: { games: UpcomingGame[]; now: Date }) {
  return (
    <section aria-labelledby="revista-em-breve">
      <h2 id="revista-em-breve" className="tab">
        Saindo em breve
      </h2>
      <ul className="mt-2 divide-y-2 divide-zinc-800">
        {games.map((g) => (
          <li key={g.id}>
            <Link href={`/jogo/${g.slug}`} className={`${ROW} grid-cols-1`}>
              <RowCursor />
              <span className="font-bold">{g.name}</span>
              <span className="-mt-2 text-sm text-zinc-400">{releasePhrase(g.release, now).text}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/lancamentos/calendario" className={`${MORE} mt-2 inline-block`}>
        Calendário completo
      </Link>
    </section>
  );
}

/** O que a comunidade do SavePoint mais zerou na semana. */
export function WeeklyList({ items }: { items: WeeklyFinished[] }) {
  return (
    <section aria-labelledby="revista-zerados">
      <h2 id="revista-zerados" className="tab">
        Mais zerados no SavePoint
      </h2>
      <ul className="mt-2 divide-y-2 divide-zinc-800">
        {items.map((w) => (
          <li key={w.game.id}>
            <Link href={`/jogo/${w.game.slug}`} className={`${ROW} grid-cols-[1fr_auto]`}>
              <RowCursor />
              <span className="font-bold">{w.game.name}</span>
              <span className="text-sm text-zinc-400">{w.count === 1 ? "1 pessoa" : `${w.count} pessoas`}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Chamada do Match, em caixa. */
export function MatchBox() {
  return (
    <section aria-labelledby="revista-match" className="panel self-start p-4">
      <h2 id="revista-match" className="tab !bg-violet-500 !text-zinc-950">
        Match de jogos
      </h2>
      <p className="font-menu mt-3 text-2xl font-semibold leading-tight text-white">Ache jogos parecidos com os que você curte</p>
      <p className="mt-1 text-[15px] text-zinc-300">Arraste umas capas para os lados e ganhe uma lista feita para você.</p>
      <Link href="/match" className={`${MORE} mt-2 inline-block`}>
        Começar o Match
      </Link>
    </section>
  );
}
