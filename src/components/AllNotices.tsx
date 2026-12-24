"use client";

import Link from "next/link";
import { markNoticesRead, useNotices } from "@/lib/browser/avisos";
import { useConta } from "@/lib/browser/conta";
import { NoticeList } from "./NoticeList";

/** Todos os avisos (até 100) da página /avisos. */
export function AllNotices() {
  const conta = useConta();
  const { status, items, unread } = useNotices(100);
  if (conta.status === "loading") return <div role="status" aria-label="Carregando avisos" className="mt-6 h-40 animate-pulse rounded-2xl bg-zinc-800/60 motion-reduce:animate-none" />;
  if (conta.status !== "user")
    return (
      <p className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-zinc-300">
        Entre na sua conta pelo botão “Entrar”, no alto da página, para ver seus avisos. <Link href="/conta" className="underline hover:text-white">Minha conta</Link>
      </p>
    );
  return (
    <section aria-label="Lista de avisos" className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-2">
      {unread > 0 && (
        <div className="flex justify-end px-3 pt-2">
          <button type="button" onClick={() => void markNoticesRead()} className="rounded text-sm font-semibold text-cyan-300 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300">
            Marcar todos como lidos
          </button>
        </div>
      )}
      {status === "error" && items.length === 0 ? (
        <p className="p-4 text-zinc-300">Não foi possível carregar os avisos agora.</p>
      ) : status === "idle" ? (
        <p className="p-4 text-zinc-400">Carregando…</p>
      ) : items.length === 0 ? (
        <p className="p-4 text-zinc-400">
          Nenhum aviso por enquanto. Siga jogos e defina preços-alvo na <Link href="/minha-lista" className="underline hover:text-white">lista de desejos</Link> para receber avisos aqui.
        </p>
      ) : (
        <NoticeList items={items} />
      )}
    </section>
  );
}
