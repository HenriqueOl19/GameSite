import type { Metadata } from "next";
import Link from "next/link";
import { PlayerCard } from "@/components/match/PlayerCard";
import { ShareButton } from "@/components/ShareButton";
import { parseShared, shareQuery } from "@/lib/match/compartilhar";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const profile = parseShared(await searchParams);
  if (!profile) return { title: "Match de jogos — SavePoint" };
  const title = `${profile.archetype.name}: meu perfil de jogador no SavePoint`;
  const description = `${profile.archetype.description} Descubra o seu no Match de jogos.`;
  const image = `/api/og/match?${shareQuery(profile)}`;
  return {
    title,
    description,
    robots: { index: false },
    openGraph: { title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function PerfilMatchPage({ searchParams }: Props) {
  const profile = parseShared(await searchParams);
  return (
    <div className="mx-auto max-w-2xl pt-8">
      {profile && (
        <>
          <PlayerCard profile={profile} label="Perfil de jogador" />
          <div className="mt-4">
            <ShareButton title={`${profile.archetype.name}: meu perfil de jogador no SavePoint`} label="Compartilhar" />
          </div>
        </>
      )}
      <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <h3 className="font-display text-xl font-bold text-white">E você, que tipo de jogador é?</h3>
        <p className="mt-2 text-zinc-300">Arraste algumas capas de jogos no Match e descubra em um minuto. Os que você curtir já vão para a sua lista.</p>
        <Link
          href="/match"
          className="bg-brand-gradient mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-bold text-zinc-950 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
        >
          Descobrir o meu perfil
        </Link>
      </div>
    </div>
  );
}
