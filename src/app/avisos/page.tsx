import type { Metadata } from "next";
import { AllNotices } from "@/components/AllNotices";

export const metadata: Metadata = { title: "Avisos — SavePoint", robots: { index: false } };

export default function AvisosPage() {
  return (
    <div className="mx-auto max-w-2xl pt-8">
      <h1 className="font-menu text-4xl font-semibold text-white">Avisos</h1>
      <p className="mt-2 text-zinc-400">Preço-alvo, respostas no fórum, lançamentos e tópicos novos dos jogos que você segue. Os avisos somem depois de 90 dias.</p>
      <AllNotices />
    </div>
  );
}
