import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ForumHeader } from "@/components/forum/ForumHeader";
import { ForumTopic } from "@/components/forum/ForumTopic";
import { getJogo } from "@/lib/catalog/catalog";

export const revalidate = 86400;

export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const game = await getJogo((await params).slug);
    return { title: game ? `Fórum de ${game.name} — SavePoint` : "Jogo não encontrado — SavePoint" };
  } catch {
    return { title: "SavePoint" };
  }
}

export default async function TopicPage({ params }: Props) {
  const { slug, id } = await params;
  const topicId = Number(id);
  if (!Number.isInteger(topicId) || topicId <= 0) notFound();
  const game = await getJogo(slug);
  if (!game) notFound();
  return (
    <div className="max-w-4xl">
      <ForumHeader slug={game.slug} gameName={game.name} inTopic />
      <ForumTopic slug={game.slug} id={topicId} />
    </div>
  );
}
