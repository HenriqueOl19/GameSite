"use client";

import { useEffect, useRef, useState } from "react";
import { signInWith } from "@/lib/browser/authClient";
import { useConta } from "@/lib/browser/conta";
import { setFollowing, useFollows, type FollowedGame } from "@/lib/browser/seguir";
import { PROVIDER_LABEL } from "@/lib/conta/config";
import { BellIcon, CheckIcon } from "./icons";
import { ProviderIcon } from "./ProviderIcon";

const TEXT = {
  full: { off: "Seguir", on: "Seguindo", offLabel: (n: string) => `Seguir ${n}`, onLabel: (n: string) => `Deixar de seguir ${n}` },
  compact: { off: "Me avise", on: "Avisaremos", offLabel: (n: string) => `Me avise quando ${n} lançar`, onLabel: (n: string) => `Não avisar mais sobre ${n}` },
};

/**
 * Seguir um jogo (avisos de lançamento e de tópicos novos no sininho). `compact` é o "Me avise" do calendário.
 * Sem conta conectada, mostra como entrar; com a conta desligada no site, não aparece.
 */
export function FollowButton({ game, variant = "full" }: { game: FollowedGame; variant?: "full" | "compact" }) {
  const conta = useConta();
  const follows = useFollows();
  const [askLogin, setAskLogin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const t = TEXT[variant];

  useEffect(() => {
    if (!askLogin) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setAskLogin(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [askLogin]);

  if (conta.status === "loading" || conta.status === "off") return null;
  const following = Boolean(follows?.some((f) => f.slug === game.slug));
  const size = variant === "full" ? "px-4 py-2 text-sm" : "px-3 py-1.5 text-xs";
  const look = following
    ? "border-cyan-400/40 bg-cyan-400/10 text-cyan-100 hover:bg-cyan-400/15"
    : "border-white/15 bg-white/5 text-white hover:border-white/30 hover:bg-white/10";

  const onClick = async () => {
    if (conta.status !== "user") {
      setAskLogin((a) => !a);
      return;
    }
    setBusy(true);
    setFailed(false);
    const ok = await setFollowing(game, !following);
    setBusy(false);
    if (!ok) setFailed(true);
  };

  return (
    <div ref={wrapRef} className="relative inline-flex flex-col items-start">
      <button
        type="button"
        onClick={() => void onClick()}
        disabled={busy || (conta.status === "user" && follows === null)}
        aria-pressed={conta.status === "user" ? following : undefined}
        aria-label={following ? t.onLabel(game.name) : t.offLabel(game.name)}
        className={`pixel-corners inline-flex items-center gap-1.5 border font-semibold transition-colors disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-cyan-300 ${size} ${look}`}
      >
        {following ? <CheckIcon className="h-4 w-4" /> : <BellIcon className="h-4 w-4" />}
        {following ? t.on : t.off}
      </button>
      {failed && (
        <p role="alert" className="mt-1 text-xs text-rose-300">
          Não deu para salvar agora. Tente de novo.
        </p>
      )}
      {askLogin && conta.status === "anon" && (
        <div role="dialog" aria-label="Entre para seguir" className="absolute left-0 top-full z-30 mt-2 w-64 rounded-xl border border-white/10 bg-zinc-900/95 p-2 shadow-2xl shadow-black/50 backdrop-blur-xl">
          <p className="px-2 pb-2 pt-1 text-xs text-zinc-300">Entre para seguir jogos e receber avisos no sininho.</p>
          {conta.providers.map((p) => (
            <button key={p} type="button" onClick={() => void signInWith(p)} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-zinc-100 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
              <ProviderIcon provider={p} />
              Entrar com {PROVIDER_LABEL[p]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
