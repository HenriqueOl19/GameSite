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
    const game = await getJogo((await params).slug);
    return { title: game ? `${ratingPageTitle("jogadores", game.name)} — GameSite` : "Jogo não encontrado — GameSite" };
  } catch {
    return { title: "GameSite" };
  }
}

export default async function Page({ params }: Props) {
  const game = await getJogo((await params).slug);
  if (!game) notFound();
  return <RatingDetail game={game} kind="jogadores" />;
}
