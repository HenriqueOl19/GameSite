import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RatingDetail, ratingPageTitle } from "@/components/RatingDetail";
import { getJogo } from "@/lib/catalog/catalog";

export const revalidate = 86400;

export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const slug = (await params).slug;
    const game = await getJogo(slug);
    if (!game) return { title: "Jogo não encontrado — SavePoint" };
    return {
      title: `${ratingPageTitle("critica", game.name)} — SavePoint`,
      description: `A nota de ${game.name} e o que a crítica achou.`,
      alternates: { canonical: `/jogo/${slug}/critica` },
    };
  } catch {
    return { title: "SavePoint" };
  }
}

export default async function Page({ params }: Props) {
  const game = await getJogo((await params).slug);
  if (!game) notFound();
  return <RatingDetail game={game} kind="critica" />;
}
