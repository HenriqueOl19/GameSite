import type { Metadata } from "next";
import { connection } from "next/server";
import { ClubView } from "@/components/clube/ClubView";
import { getTemposParaZerar } from "@/lib/catalog/catalog";
import { getClubPage, type ClubPage } from "@/lib/clube/dados";
import { ensureClubNow } from "@/lib/clube/rota";
import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";

export const metadata: Metadata = {
  title: "Clube do jogo do mês — SavePoint",
  description: "Todo mês a comunidade do SavePoint joga o mesmo jogo, conversa no fórum a cada semana e vota no próximo.",
  alternates: { canonical: "/clube" },
};

async function load(): Promise<{ page: ClubPage; hours: number | null } | "off" | "error"> {
  // Muda com a data e cria o mês na primeira visita: nunca no build.
  await connection();
  const pool = getPool();
  if (!pool) return "off";
  try {
    const db = pool as unknown as Db;
    const now = Date.now();
    await ensureClubNow(db, now);
    const page = await getClubPage(db, now);
    const times = page.game ? await getTemposParaZerar([page.game.id]).catch(() => ({}) as Record<number, number>) : {};
    const secs = page.game ? times[page.game.id] : undefined;
    return { page, hours: secs ? Math.max(1, Math.round(secs / 3600)) : null };
  } catch {
    return "error";
  }
}

export default async function ClubePage() {
  const r = await load();
  return (
    <div className="pt-8">
      <h1 className="font-menu text-3xl font-semibold text-white sm:text-4xl">Clube do jogo do mês</h1>
      <p className="mt-2 max-w-2xl text-zinc-400">Todo mês a comunidade joga o mesmo jogo, conversa a cada semana e vota no próximo.</p>
      {r === "off" ? (
        <p className="mt-6 text-zinc-300">O clube ainda não está disponível.</p>
      ) : r === "error" ? (
        <p role="alert" className="mt-6 text-rose-300">
          Não foi possível carregar o clube agora. Tente de novo em instantes.
        </p>
      ) : (
        <ClubView page={r.page} hours={r.hours} />
      )}
    </div>
  );
}
