import type { Metadata } from "next";
import { Comecar } from "@/components/comecar/Comecar";
import { safeReturnPath } from "@/lib/perfil/gosto";

export const metadata: Metadata = {
  title: "Comece aqui: seus consoles e seu gosto — SavePoint",
  robots: { index: false, follow: true },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ComecarPage({ searchParams }: Props) {
  const { voltar } = await searchParams;
  return <Comecar voltar={safeReturnPath(typeof voltar === "string" ? voltar : undefined)} />;
}
