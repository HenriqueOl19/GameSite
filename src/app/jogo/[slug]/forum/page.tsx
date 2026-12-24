import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ForumHeader } from "@/components/forum/ForumHeader";
import { ForumTopics } from "@/components/forum/ForumTopics";
import { getJogo } from "@/lib/catalog/catalog";

export const revalidate = 86400;

export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const game = await getJogo((await params).slug);
    return { title: game ? `Fórum de ${game.name} — SavePoint` : "Jogo não encontrado — SavePoint" };
  } catch {
    return { title: "SavePoint" };
  }
}

export default async function ForumPage({ params }: Props) {
  const game = await getJogo((await params).slug);
  if (!game) notFound();
  return (
    <div className="max-w-4xl">
      <ForumHeader slug={game.slug} gameName={game.name} />
      <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">Fórum de {game.name}</h1>
      <p className="mt-2 text-sm text-zinc-400">Dicas, platina, bugs e conversa sobre o jogo. Posts passam por uma verificação automática antes de aparecer.</p>
      <ForumTopics slug={game.slug} gameName={game.name} />
    </div>
  );
}
