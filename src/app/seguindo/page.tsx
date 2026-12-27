import type { Metadata } from "next";
import { FollowingFeed } from "@/components/pessoas/FollowingFeed";

export const metadata: Metadata = { title: "Seguindo — SavePoint", robots: { index: false } };

export default function SeguindoPage() {
  return (
    <div className="pt-8">
      <h1 className="font-menu text-3xl font-semibold text-white sm:text-4xl">Seguindo</h1>
      <p className="mt-2 max-w-2xl text-zinc-400">O que as pessoas que você segue zeraram, avaliaram e criaram nos últimos 30 dias.</p>
      <FollowingFeed />
    </div>
  );
}
