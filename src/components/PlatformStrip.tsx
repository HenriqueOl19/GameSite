import { PLATFORM_LABEL } from "@/lib/catalog/platforms";
import type { PlatformAvailability, PlatformFamily } from "@/lib/catalog/types";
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
  const anyAvailable = platforms.some((p) => p.available);
  if (!anyAvailable && otherPlatforms.length === 0) return null;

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
              return (
                <li
                  key={family}
                  data-available={available ? "true" : "false"}
                  style={available ? { borderColor: `${color}99`, backgroundColor: `${color}1a`, color } : undefined}
                  className={`flex min-w-[5.5rem] flex-col items-center justify-center gap-1 rounded-xl border px-3 py-2 text-center ${
                    available ? "" : "border-white/10 text-zinc-400"
                  }`}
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
                </li>
              );
            })}
          </ul>
        </>
      )}
      {otherPlatforms.length > 0 && (
        <p className="mt-2 text-xs text-zinc-500">Também em: {otherPlatforms.join(", ")}</p>
      )}
    </div>
  );
}
