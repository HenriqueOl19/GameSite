import Image from "next/image";
import Link from "next/link";
import type { ClubPage } from "@/lib/clube/dados";
import { monthName, VOTING_DAY } from "@/lib/clube/datas";
import { ClubJoin } from "./ClubJoin";
import { ClubVote } from "./ClubVote";

const panel = "rounded-2xl border border-white/10 bg-white/[0.03] p-5";
const sectionTitle = "font-display text-xl font-bold text-white";

/** Página do clube: jogo do mês, conversa por semana, votação e meses anteriores. */
function Voting({ page }: { page: ClubPage }) {
  return (
    <section id="votacao" aria-labelledby="clube-votacao">
      <h2 id="clube-votacao" className={sectionTitle}>
        Votação de {monthName(page.voting.month)}
      </h2>
      {page.voting.open && page.voting.candidates.length > 0 ? (
        <>
          <p className="mt-1 text-sm text-zinc-400">Escolha o jogo do próximo mês. Dá para trocar o voto até o fim do mês; o resultado aparece depois que você vota.</p>
          <div className="mt-4">
            <ClubVote month={page.voting.month} candidates={page.voting.candidates} />
          </div>
        </>
      ) : (
        <p className={`${panel} mt-3 text-sm text-zinc-300`}>
          A votação do jogo de {monthName(page.voting.month)} abre no dia {VOTING_DAY}, com 4 candidatos que dá para zerar em um mês.
        </p>
      )}
    </section>
  );
}

export function ClubView({ page, hours }: { page: ClubPage; hours: number | null }) {
  const g = page.game;
  if (!g) {
    if (!page.voting.open || page.voting.candidates.length === 0) return <p className={`${panel} mt-6 text-zinc-300`}>O clube começa em breve. Volte daqui a pouco.</p>;
    return (
      <div className="mt-6 space-y-8">
        <p className={`${panel} text-lg text-zinc-100`}>O primeiro jogo do clube começa em {monthName(page.voting.month)}. Vote abaixo para escolher!</p>
        <Voting page={page} />
      </div>
    );
  }
  const pct = page.members > 0 ? (page.finished / page.members) * 100 : 0;
  const nextWeek = page.topics.length + 1;
  return (
    <div className="mt-6 space-y-8">
      <section aria-labelledby="clube-jogo" className={`${panel} flex flex-col gap-5 sm:flex-row`}>
        <Link href={`/jogo/${g.slug}`} className="relative block aspect-[3/4] w-40 shrink-0 overflow-hidden rounded-xl bg-zinc-800">
          {g.coverUrl ? <Image src={g.coverUrl} alt={g.name} fill sizes="160px" className="object-cover" priority /> : <span className="flex h-full items-end p-3 text-sm">{g.name}</span>}
        </Link>
        <div className="min-w-0 flex-1">
          <h2 id="clube-jogo" className="font-display text-2xl font-bold text-white sm:text-3xl">
            Clube de {monthName(page.month)}: {g.name}
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            {hours !== null && <span>~{hours} h para zerar</span>}
            {hours !== null && " · "}
            <Link href={`/jogo/${g.slug}`} className="underline hover:text-white">
              Ver preços e detalhes
            </Link>
          </p>
          <div className="mt-4">
            <ClubJoin game={g} />
          </div>
          <p className="mt-4 text-sm text-zinc-300">
            {page.members} no clube · {page.finished} já zeraram
          </p>
          <div aria-hidden="true" className="mt-2 h-2 max-w-sm rounded-full bg-white/5">
            <div className="bg-brand-gradient h-full rounded-full" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-3 text-xs text-zinc-500">Zere o jogo até o fim do mês (marque Zerei na sua lista) para ganhar o selo Membro do clube.</p>
        </div>
      </section>

      <section aria-labelledby="clube-conversa">
        <h2 id="clube-conversa" className={sectionTitle}>
          Conversa
        </h2>
        <ul className="mt-3 divide-y divide-white/5 rounded-2xl border border-white/10 bg-white/[0.03]">
          {page.topics.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-3">
              <Link href={`/jogo/${g.slug}/forum/${t.id}`} className="font-semibold text-white hover:text-cyan-200">
                {t.title}
              </Link>
              <span className="shrink-0 text-sm tabular-nums text-zinc-400">{t.replies === 1 ? "1 resposta" : `${t.replies} respostas`}</span>
            </li>
          ))}
          {page.nextTopicDay !== null && (
            <li className="px-5 py-3 text-sm text-zinc-500">
              Semana {nextWeek} abre no dia {page.nextTopicDay}
            </li>
          )}
        </ul>
      </section>

      <Voting page={page} />

      {page.history.length > 0 && (
        <section aria-labelledby="clube-anteriores">
          <h2 id="clube-anteriores" className={sectionTitle}>
            Meses anteriores
          </h2>
          <ul aria-label="Meses anteriores" className="mt-3 grid gap-2 sm:grid-cols-2">
            {page.history.map((h) => (
              <li key={h.month} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
                <Link href={`/jogo/${h.game.slug}`} className="font-semibold text-white hover:text-cyan-200">
                  <span className="capitalize">{monthName(h.month)}</span> {h.month.slice(0, 4)}: {h.game.name}
                </Link>
                <span className="shrink-0 text-xs text-zinc-400">
                  {h.members} participaram, {h.finished} zeraram
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
