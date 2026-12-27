import type { Metadata } from "next";
import { ContaPanel } from "@/components/ContaPanel";
import { ConsolesSection } from "@/components/plataformas/ConsolesSection";

export const metadata: Metadata = { title: "Minha conta — SavePoint", robots: { index: false } };

export default function ContaPage() {
  return (
    <div className="max-w-3xl pt-8">
      <h1 className="font-menu text-3xl font-semibold text-white sm:text-4xl">Minha conta</h1>
      <ContaPanel />
      <ConsolesSection />
    </div>
  );
}
