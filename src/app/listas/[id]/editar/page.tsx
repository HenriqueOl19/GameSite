import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EditList } from "@/components/listas/EditList";
import { listIdOf } from "@/lib/listas/slug";

export const metadata: Metadata = { title: "Editar lista — SavePoint", robots: { index: false } };

export default async function EditarListaPage({ params }: { params: Promise<{ id: string }> }) {
  const id = listIdOf((await params).id);
  if (!id) notFound();
  return (
    <div className="pt-8">
      <Link href="/listas" className="text-sm text-zinc-400 hover:text-white">
        ← Listas da comunidade
      </Link>
      <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">Editar lista</h1>
      <EditList id={id} />
    </div>
  );
}
