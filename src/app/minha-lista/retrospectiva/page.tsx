import type { Metadata } from "next";
import Link from "next/link";
import { Recap } from "@/components/Recap";

export const metadata: Metadata = { title: "Minha retrospectiva — SavePoint", robots: { index: false } };

export default function RetrospectivaPage() {
  return (
    <div className="pt-8">
      <Link href="/minha-lista" className="text-sm text-zinc-400 hover:text-white">
        ← Minha lista
      </Link>
      <h1 className="mt-2 font-menu text-3xl font-semibold text-white sm:text-4xl">Minha retrospectiva</h1>
      <Recap currentYear={new Date().getFullYear()} />
    </div>
  );
}
