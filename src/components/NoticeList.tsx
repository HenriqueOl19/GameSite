"use client";

import Link from "next/link";
import { markNoticesRead, type Notice } from "@/lib/browser/avisos";
import { timeAgo } from "@/lib/browser/tempo";

const KIND_ICON: Record<Notice["kind"], string> = { alvo: "R$", resposta: "💬", solucao: "✓", topico: "＋", lancamento: "★", clube: "🎮", seguidor: "👤", gosto: "♥" };

/** Lista de avisos (sininho e página /avisos). Clicar marca como lido. */
export function NoticeList({ items, onNavigate }: { items: Notice[]; onNavigate?: () => void }) {
  return (
    <ul className="divide-y divide-white/5">
      {items.map((n) => (
        <li key={n.id}>
          <Link
            href={n.href}
            onClick={() => {
              void markNoticesRead(n.id);
              onNavigate?.();
            }}
            className="flex items-start gap-3 rounded-lg px-3 py-2.5 hover:bg-white/5 focus-visible:bg-white/10 focus-visible:outline-none"
          >
            {n.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={n.image} alt="" className="h-12 w-9 shrink-0 rounded object-cover" loading="lazy" />
            ) : (
              <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-bold text-cyan-200">
                {KIND_ICON[n.kind] ?? "•"}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className={`block text-sm ${n.read ? "text-zinc-300" : "font-semibold text-white"}`}>{n.text}</span>
              <span className="mt-0.5 block text-xs text-zinc-500">{timeAgo(n.createdAt)}</span>
            </span>
            {!n.read && (
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-cyan-400">
                <span className="sr-only">Não lido</span>
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
