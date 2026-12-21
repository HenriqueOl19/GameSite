import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GameRow } from "@/components/GameRow";
import { getJogo } from "@/lib/catalog/catalog";

export const revalidate = 86400;

// Nenhuma página gerada no build; cada jogo é gerado na 1ª visita e fica em cache (ISR).
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const game = await getJogo((await params).slug);
    return { title: game ? `${game.name} — GameSite` : "Jogo não encontrado — GameSite" };
  } catch {
    return { title: "GameSite" };
  }
}

export default async function GamePage({ params }: Props) {
  const game = await getJogo((await params).slug);
  if (!game) notFound();

  const hasMedia = game.videoId !== null || game.screenshots.length > 0;
  const facts = [game.year, game.developer].filter(Boolean).join(" · ");

  return (
    <article>
      <div className="relative -mx-4 h-56 overflow-hidden bg-gradient-to-br from-violet-900 to-slate-900 sm:mx-0 sm:mt-6 sm:h-72 sm:rounded-xl">
        {game.heroUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={game.heroUrl} alt="" className="h-full w-full object-cover opacity-60" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 to-transparent" />
      </div>

      <div className="relative -mt-24 flex flex-col gap-6 px-2 sm:flex-row sm:px-6">
        <div className="relative aspect-[3/4] w-36 shrink-0 overflow-hidden rounded-lg bg-zinc-800 shadow-xl ring-1 ring-white/10 sm:w-44">
          {game.coverUrl ? (
            <Image src={game.coverUrl} alt={`Capa de ${game.name}`} fill sizes="176px" className="object-cover" />
          ) : (
            <div className="flex h-full items-end p-2 text-sm text-zinc-300">{game.name}</div>
          )}
        </div>

        <div className="sm:pt-24">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold text-white">{game.name}</h1>
            {game.rating !== null && (
              <span className="rounded bg-emerald-700 px-2 py-0.5 text-sm font-bold text-white">{game.rating}</span>
            )}
          </div>
          {facts && <p className="mt-1 text-zinc-400">{facts}</p>}
          {game.tags.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {game.tags.map((tag) => (
                <li key={tag.name}>
                  {tag.styleSlug ? (
                    <Link
                      href={`/estilo/${tag.styleSlug}`}
                      className="rounded-full bg-zinc-800 px-3 py-1 text-xs text-zinc-200 hover:bg-violet-700"
                    >
                      {tag.name}
                    </Link>
                  ) : (
                    <span className="rounded-full bg-zinc-800 px-3 py-1 text-xs text-zinc-400">{tag.name}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
          {game.platforms.length > 0 && <p className="mt-3 text-sm text-zinc-500">{game.platforms.join(" · ")}</p>}
        </div>
      </div>

      {game.summary && <p className="mt-8 max-w-3xl leading-relaxed text-zinc-300">{game.summary}</p>}

      {hasMedia && (
        <section className="mt-10">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-violet-300">Imagens e trailer</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {game.videoId && (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${game.videoId}`}
                title={`Trailer de ${game.name}`}
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="aspect-video w-full rounded-lg sm:col-span-2"
              />
            )}
            {game.screenshots.slice(0, 6).map((src) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} src={src} alt={`Imagem de ${game.name}`} loading="lazy" className="w-full rounded-lg" />
            ))}
          </div>
        </section>
      )}

      <GameRow title="Se você curtiu este, experimente" games={game.similar} />
    </article>
  );
}
