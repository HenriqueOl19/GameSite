import type { Metadata } from "next";
import { CompareLists } from "@/components/pessoas/CompareLists";

export const metadata: Metadata = { title: "Comparar listas — SavePoint", robots: { index: false } };

export default async function CompararPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  return (
    <div className="max-w-5xl pt-6 sm:pt-8">
      <CompareLists handle={handle} />
    </div>
  );
}
