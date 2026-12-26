"use client";

import { PLATFORM_LABEL } from "@/lib/catalog/platforms";
import type { PlatformAvailability, PlatformFamily } from "@/lib/catalog/types";
import { useMyPlatforms } from "@/lib/browser/plataformas";
import { parsePlatforms } from "@/lib/plataformas/validar";
import { PlatformIcon } from "./PlatformIcon";

const FAMILY_COLOR: Record<PlatformFamily, string> = {
  pc: "#22d3ee",
  playstation: "#2563eb",
  xbox: "#16a34a",
  nintendo: "#e11d48",
  mobile: "#a78bfa",
};

export function PlatformStrip({
  platforms,
  otherPlatforms,
}: {
  platforms: PlatformAvailability[];
  otherPlatforms: string[];
}) {
  const mine = parsePlatforms(useMyPlatforms() ?? []);
  const anyAvailable = platforms.some((p) => p.available);
  if (!anyAvailable && otherPlatforms.length === 0) return null;
  const ownedHere = platforms.filter((p) => p.available && mine.includes(p.family));

  return (
    <div className="mt-5">
      {anyAvailable && (
        <>
          <p id="plataformas-titulo" className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Plataformas
          </p>
          <ul aria-labelledby="plataformas-titulo" className="flex flex-wrap gap-2">
            {platforms.map(({ family, available, versions }) => {
              const label = PLATFORM_LABEL[family];
              const color = FAMILY_COLOR[family];
              const owned = available && mine.includes(family);
              return (
                <li
                  key={family}
                  data-available={available ? "true" : "false"}
                  data-mine={owned ? "true" : undefined}
                  style={available ? { borderColor: `${color}99`, backgroundColor: `${color}1a`, color } : undefined}
                  className={`relative flex min-w-[5.5rem] flex-col items-center justify-center gap-1 rounded-xl border px-3 py-2 text-center ${
                    available ? "" : "border-white/10 text-zinc-400"
                  } ${owned ? "ring-2 ring-offset-2 ring-offset-zinc-950" : ""}`}
                >
                  <span className="sr-only">
                    {available ? `${label}: disponível em ${versions.join(", ")}` : `${label}: não disponível`}
                  </span>
                  <PlatformIcon family={family} className={available ? "h-6 w-6" : "h-6 w-6 opacity-40"} />
                  <span aria-hidden="true" className={`text-xs font-semibold ${available ? "text-zinc-100" : "text-zinc-400"}`}>
                    {label}
                  </span>
                  {available && (
                    <span aria-hidden="true" className="text-[11px] leading-tight text-zinc-300">
                      {versions.join(" · ")}
                    </span>
                  )}
                  {owned && (
                    <span className="absolute -top-2.5 rounded-full bg-emerald-400 px-1.5 py-px text-[10px] font-bold leading-tight text-zinc-950">Você tem</span>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
      {anyAvailable && mine.length > 0 && (
        <p className={`mt-3 text-sm font-medium ${ownedHere.length > 0 ? "text-emerald-200" : "text-amber-200"}`}>
          {ownedHere.length > 0
            ? ownedHere.map((p) => `Tem no seu ${PLATFORM_LABEL[p.family]}: ${p.versions.join(", ")}`).join(" · ")
            : `Não sai nos seus consoles (${mine.map((f) => PLATFORM_LABEL[f]).join(", ")})`}
        </p>
      )}
      {otherPlatforms.length > 0 && (
        <p className="mt-2 text-xs text-zinc-500">Também em: {otherPlatforms.join(", ")}</p>
      )}
    </div>
  );
}
