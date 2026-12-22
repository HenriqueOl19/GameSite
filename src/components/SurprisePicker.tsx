"use client";

import { useId, useState } from "react";
import { useList } from "@/lib/browser/lista";
import { useRecent } from "@/lib/browser/vistos";
import { PLATFORM_FAMILIES, PLATFORM_LABEL, platformSlug } from "@/lib/catalog/platforms";
import type { PlatformFamily } from "@/lib/catalog/types";
import { SurpriseLink } from "./SurpriseLink";

/** Quantos jogos salvos/vistos vão para o sorteio pelo gosto (a rota usa no máximo 24). */
const MAX_TASTE = 24;

const chip = (on: boolean) =>
  `rounded-full border px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-cyan-300 ${
    on ? "border-cyan-300/70 bg-cyan-400/20 text-white" : "border-white/10 bg-white/5 text-zinc-300 hover:text-white"
  }`;

/** Faixa "Me surpreenda" da home: plataforma e, se houver jogos salvos ou vistos, o gosto da pessoa. */
export function SurprisePicker() {
  const list = useList();
  const recent = useRecent();
  const [platform, setPlatform] = useState<PlatformFamily | null>(null);
  const [useTaste, setUseTaste] = useState(false);
  const tasteId = useId();

  const tasteSlugs = [
    ...new Set([
      ...Object.values(list ?? {})
        .sort((a, b) => b.addedAt - a.addedAt)
        .map((g) => g.slug),
      ...(recent ?? []).map((g) => g.slug),
    ]),
  ].slice(0, MAX_TASTE);

  const params = new URLSearchParams();
  if (platform) params.set("plataforma", platformSlug(platform));
  if (useTaste && tasteSlugs.length > 0) params.set("gosto", tasteSlugs.join(","));
  // Vírgulas legíveis na URL (são válidas na query).
  const query = params.toString().replace(/%2C/g, ",");

  return (
    <div className="mt-6 rounded-2xl border border-white/10 bg-gradient-to-r from-cyan-500/10 via-white/[0.03] to-violet-500/10 px-4 py-4 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="font-display text-base font-bold text-white">Sem ideia do que jogar?</p>
          <p className="text-sm text-zinc-400">A gente sorteia um jogo bem avaliado.</p>
        </div>
        <SurpriseLink query={query} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
        <div role="group" aria-label="Plataforma" className="flex flex-wrap gap-1.5">
          <button type="button" aria-pressed={platform === null} onClick={() => setPlatform(null)} className={chip(platform === null)}>
            Todas
          </button>
          {PLATFORM_FAMILIES.map((f) => (
            <button key={f} type="button" aria-pressed={platform === f} onClick={() => setPlatform(f)} className={chip(platform === f)}>
              {PLATFORM_LABEL[f]}
            </button>
          ))}
        </div>
        {tasteSlugs.length > 0 && (
          <label htmlFor={tasteId} className="inline-flex cursor-pointer items-center gap-2 text-sm text-zinc-200">
            <input
              id={tasteId}
              type="checkbox"
              checked={useTaste}
              onChange={(e) => setUseTaste(e.target.checked)}
              className="h-4 w-4 accent-violet-500"
            />
            Com base no meu gosto
            <span className="text-xs text-zinc-500">(jogos salvos e vistos)</span>
          </label>
        )}
      </div>
    </div>
  );
}
