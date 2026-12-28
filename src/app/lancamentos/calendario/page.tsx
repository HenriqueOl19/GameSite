import type { Metadata } from "next";
import Link from "next/link";
import { FollowButton } from "@/components/FollowButton";
import { PlatformFilter } from "@/components/PlatformFilter";
import { PlatformIcon } from "@/components/PlatformIcon";
import { getCalendario, type UpcomingGame } from "@/lib/catalog/catalog";
import { groupCalendar, type Calendar } from "@/lib/catalog/calendario";
import { releasePhrase } from "@/lib/catalog/detalhes";
import { PLATFORM_LABEL } from "@/lib/catalog/platforms";
import { resolvePlatforms } from "@/lib/plataformas/consoles";
import { getMyConsoles } from "@/lib/plataformas/consolesServidor";

export const revalidate = 21600;
export const metadata: Metadata = {
  title: "Calendário de lançamentos — SavePoint",
  description: "Os jogos que chegam nos próximos 6 meses, dia a dia. Peça para ser avisado no lançamento.",
  alternates: { canonical: "/lancamentos/calendario" },
};

const MONTH_NAMES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

function GameItem({ game, when }: { game: UpcomingGame; when?: string }) {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-2">
      {game.coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={game.coverUrl} alt="" loading="lazy" className="h-20 w-15 shrink-0 rounded-lg object-cover" />
      ) : (
        <span aria-hidden="true" className="h-20 w-15 shrink-0 rounded-lg bg-white/10" />
      )}
      <div className="min-w-0 flex-1">
        <Link href={`/jogo/${game.slug}`} className="line-clamp-2 font-semibold text-white hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300">
          {game.name}
        </Link>
        {when && <p className="text-xs text-zinc-400">{when}</p>}
        {game.platformFamilies.length > 0 && (
          <p className="mt-1 flex gap-1.5 text-zinc-400" aria-label={`Plataformas: ${game.platformFamilies.map((p) => PLATFORM_LABEL[p]).join(", ")}`}>
            {game.platformFamilies.map((p) => (
              <PlatformIcon key={p} family={p} className="h-4 w-4" />
            ))}
          </p>
        )}
        <div className="mt-2">
          <FollowButton game={{ slug: game.slug, name: game.name, coverUrl: game.coverUrl }} variant="compact" />
        </div>
      </div>
    </li>
  );
}

/** "Mais para frente" é longo e cheio de jogos pouco conhecidos: só os com capa, até 30. */
const LATER_MAX = 30;

const GRID = "grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-3";
const H2 = "font-display text-2xl font-bold text-white";

function CalendarView({ calendar, now }: { calendar: Calendar; now: Date }) {
  const later = calendar.later.filter((g) => g.coverUrl).slice(0, LATER_MAX);
  return (
    <>
      {calendar.months.map((m) => {
        const monthName = MONTH_NAMES[Number(m.key.slice(5)) - 1];
        return (
          <section key={m.key} aria-labelledby={`mes-${m.key}`} className="mt-10">
            <h2 id={`mes-${m.key}`} className={H2}>
              {m.label}
            </h2>
            <ol className="mt-4">
              {m.days.map((d) => (
                <li key={d.day} aria-label={`${d.day} de ${monthName}, ${d.weekday}`} className="flex gap-4 border-t border-white/10 py-4">
                  <div aria-hidden="true" className="w-12 shrink-0 text-center">
                    <span className="block font-display text-3xl font-bold leading-none text-white">{d.day}</span>
                    <span className="mt-1 block text-xs uppercase text-zinc-400">{d.weekday}</span>
                  </div>
                  <ul className={GRID}>
                    {d.games.map((g) => (
                      <GameItem key={g.id} game={g} />
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
            {m.undated.length > 0 && (
              <div className="border-t border-white/10 pt-4">
                <h3 className="font-display text-base font-semibold text-zinc-200">Sem dia definido</h3>
                <ul className={`${GRID} mt-3`}>
                  {m.undated.map((g) => (
                    <GameItem key={g.id} game={g} />
                  ))}
                </ul>
              </div>
            )}
          </section>
        );
      })}
      {later.length > 0 && (
        <section aria-labelledby="mais-para-frente" className="mt-12">
          <h2 id="mais-para-frente" className={H2}>
            Mais para frente
          </h2>
          <p className="mt-1 text-sm text-zinc-400">Jogos que só têm o trimestre ou o ano de lançamento.</p>
          <ul className={`${GRID} mt-4`}>
            {later.map((g) => (
              <GameItem key={g.id} game={g} when={releasePhrase(g.release, now).text.replace(/^(Previsto para o|Previsto para|Lança em) /, "")} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

type Props = { searchParams: Promise<{ plataforma?: string | string[] }> };

export default async function CalendarioPage({ searchParams }: Props) {
  const mine = await getMyConsoles();
  const { families, active } = resolvePlatforms((await searchParams).plataforma, mine);
  const now = new Date();
  let calendar: Calendar | null = null;
  try {
    calendar = groupCalendar(await getCalendario(now, families));
  } catch {
    calendar = null;
  }
  const empty = calendar !== null && calendar.months.length === 0 && calendar.later.length === 0;

  return (
    <div className="pt-8">
      <header className="relative">
        <h1 className="font-menu text-4xl font-semibold text-white">Calendário de lançamentos</h1>
        <p className="mt-2 max-w-2xl text-zinc-400">
          Os jogos mais aguardados dos próximos 6 meses, dia a dia. Toque em “Me avise” para receber um aviso no sininho quando o jogo sair.
        </p>
        <Link href="/lancamentos" className="mt-3 inline-block text-sm font-semibold text-cyan-300 hover:text-cyan-200">
          Voltar para Lançamentos
        </Link>
      </header>
      <PlatformFilter basePath="/lancamentos/calendario" active={active} mine={mine} />
      {calendar === null ? (
        <p role="alert" className="mt-8 rounded-xl bg-zinc-900 p-4 text-zinc-300">
          Não foi possível carregar o calendário agora.
        </p>
      ) : empty ? (
        <p className="mt-8 text-zinc-400">Nenhum lançamento encontrado para os próximos meses.</p>
      ) : (
        <CalendarView calendar={calendar} now={now} />
      )}
    </div>
  );
}
