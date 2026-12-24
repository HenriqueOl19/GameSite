"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useConta } from "@/lib/browser/conta";
import { useList } from "@/lib/browser/lista";
import { useGoals } from "@/lib/browser/metas";
import { takeNewBadges } from "@/lib/browser/selosVistos";
import { gameBadges, type MotorItem } from "@/lib/conquistas/motor";

const HIDE_AFTER_MS = 8000;
/** Dependem de dados de fora da lista (tempos, curtidas, histórico do clube): ficam só na página de conquistas. */
const SKIP = new Set(["curtinhos", "curador", "membro-clube", "clube-fiel"]);

/** "Selo desbloqueado: X" quando a lista ganha um selo novo. Espera a conta carregar para não avisar a lista inteira da conta. */
export function BadgeToast() {
  const list = useList();
  const goals = useGoals();
  const conta = useConta();
  const [labels, setLabels] = useState<string[]>([]);

  useEffect(() => {
    if (list === null || goals === null || conta.status === "loading") return;
    const earned = gameBadges(Object.values(list) as MotorItem[], { now: Date.now(), goals }).filter((b) => b.earned && !SKIP.has(b.id));
    const fresh = new Set(takeNewBadges(earned.map((b) => b.id)));
    // Atualiza o aviso a partir de uma mudança de fora (a lista no localStorage).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (fresh.size > 0) setLabels(earned.filter((b) => fresh.has(b.id)).map((b) => b.label));
  }, [list, goals, conta.status]);

  useEffect(() => {
    if (labels.length === 0) return;
    const t = setTimeout(() => setLabels([]), HIDE_AFTER_MS);
    return () => clearTimeout(t);
  }, [labels]);

  if (labels.length === 0) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-center gap-3 rounded-xl border border-violet-400/50 bg-zinc-900/95 px-4 py-3 text-sm text-zinc-100 shadow-lg backdrop-blur"
    >
      <span aria-hidden="true" className="text-xl">
        🏅
      </span>
      <p className="flex-1">
        {labels.length === 1 ? "Selo desbloqueado" : "Selos desbloqueados"}: <strong className="text-white">{labels.join(", ")}</strong>
      </p>
      <Link href="/minha-lista/conquistas" onClick={() => setLabels([])} className="font-semibold text-cyan-300 hover:text-cyan-200">
        Ver conquistas
      </Link>
      <button
        type="button"
        aria-label="Fechar aviso"
        onClick={() => setLabels([])}
        className="-m-1 rounded p-1 text-zinc-400 hover:text-zinc-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
      >
        ✕
      </button>
    </div>
  );
}
