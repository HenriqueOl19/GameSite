import { formatCount, formatLongDate } from "@/lib/catalog/detalhes";
import { getSteamReviews, type SteamReview, type SteamReviews as Data } from "@/lib/steam/reviews";

function Thumb({ up }: { up: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`h-4 w-4 ${up ? "" : "rotate-180"}`} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 11v9H4v-9h3zM7 11l4-7a2 2 0 0 1 3 2l-1 4h5a2 2 0 0 1 2 2.3l-1.2 6A2 2 0 0 1 16.8 20H7" />
    </svg>
  );
}

function ReviewCard({ review }: { review: SteamReview }) {
  return (
    <article className="flex flex-col rounded-2xl border border-white/10 bg-zinc-900/60 p-5">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-bold ${
            review.recommended ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"
          }`}
        >
          <Thumb up={review.recommended} />
          {review.recommended ? "Recomenda" : "Não recomenda"}
        </span>
        {review.hours !== null && (
          <span className="text-zinc-400">{`${formatCount(review.hours)} h ${review.hours === 1 ? "jogada" : "jogadas"}`}</span>
        )}
        {review.createdAt > 0 && <span className="text-zinc-500">{formatLongDate(review.createdAt)}</span>}
      </header>
      <p className="mt-3 flex-1 whitespace-pre-line text-[15px] leading-relaxed text-zinc-200">{review.text}</p>
      <footer className="mt-4 flex items-center justify-between gap-3 text-xs text-zinc-400">
        <span>{review.helpful === 1 ? "1 pessoa achou útil" : `${formatCount(review.helpful)} pessoas acharam útil`}</span>
        {review.url && (
          <a
            href={review.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Ver na Steam (abre em nova aba)"
            className="font-semibold text-cyan-300 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300"
          >
            Ver na Steam ↗
          </a>
        )}
      </footer>
    </article>
  );
}

/** Lista visual das avaliações (sem buscar nada), usada pela seção e nos testes. */
export function SteamReviewsList({ data, allUrl }: { data: Data; allUrl: string }) {
  const { summary } = data;
  return (
    <section aria-labelledby="steam-avaliacoes" className="mt-12">
      <h2 id="steam-avaliacoes" className="flex items-center gap-3 font-display text-xl font-bold text-white">
        <span aria-hidden="true" className="bg-brand-gradient h-5 w-1 rounded-full" />
        O que os jogadores dizem na Steam
      </h2>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-white/10 bg-white/5 p-4">
        {summary.label && <span className="font-display text-lg font-bold text-white">{summary.label}</span>}
        {summary.percentPositive !== null && (
          <span className="flex items-center gap-2 text-sm text-zinc-300">
            <span aria-hidden="true" className="relative h-2 w-28 overflow-hidden rounded-full bg-white/10">
              <span className="absolute inset-y-0 left-0 rounded-full bg-emerald-500" style={{ width: `${summary.percentPositive}%` }} />
            </span>
            <span>{`${summary.percentPositive}% recomendam`}</span>
          </span>
        )}
        <span className="text-sm text-zinc-400">{`${formatCount(summary.total)} avaliações em português`}</span>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {data.reviews.map((r) => (
          <ReviewCard key={r.id} review={r} />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className="text-zinc-500">Avaliações de jogadores da Steam, as mais úteis em português.</span>
        <a
          href={allUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Ver todas as avaliações na Steam (abre em nova aba)"
          className="font-semibold text-cyan-300 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300"
        >
          Ver todas na Steam ↗
        </a>
      </div>
    </section>
  );
}

/** Busca (no servidor, com cache) e mostra as avaliações. Sem avaliações ou com falha, não mostra nada. */
export async function SteamReviews({ appId, storeUrl }: { appId: number; storeUrl: string }) {
  const data = await getSteamReviews(appId);
  if (!data) return null;
  return <SteamReviewsList data={data} allUrl={`${storeUrl.split("#")[0]}#app_reviews_hash`} />;
}

export function SteamReviewsSkeleton() {
  return (
    <div role="status" aria-label="Carregando avaliações da Steam" className="mt-12">
      <div className="h-6 w-72 animate-pulse rounded-md bg-zinc-800/70 motion-reduce:animate-none" />
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="h-40 animate-pulse rounded-2xl bg-zinc-800/70 motion-reduce:animate-none" />
        ))}
      </div>
    </div>
  );
}
