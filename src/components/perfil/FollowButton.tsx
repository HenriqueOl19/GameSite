"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useConta } from "@/lib/browser/conta";
import { useSignIn } from "@/components/clube/useMyClub";

type State = { followers: number; following: boolean };

const countLabel = (n: number) => (n === 1 ? "1 seguidor" : `${n} seguidores`);

/** Seguidores do perfil e o botão Seguir / Seguindo (muda na hora e desfaz se o servidor recusar). */
export function FollowButton({ handle, mine }: { handle: string; mine: boolean }) {
  const conta = useConta();
  const signIn = useSignIn();
  const signedIn = conta.status === "user";
  const [state, setState] = useState<State | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`/api/pessoas/seguir?u=${encodeURIComponent(handle)}`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<State>) : null))
      .then((v) => v && alive && setState(v))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [handle, signedIn]);

  async function toggle() {
    if (!signedIn) return signIn();
    if (!state) return;
    const before = state;
    const on = !state.following;
    setState({ following: on, followers: Math.max(0, state.followers + (on ? 1 : -1)) });
    setBusy(true);
    setError(false);
    try {
      const r = await fetch("/api/pessoas/seguir", {
        method: on ? "PUT" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ u: handle }),
      });
      if (!r.ok) throw new Error(String(r.status));
    } catch {
      setState(before);
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  const count = state && <span className="text-sm text-zinc-300">{countLabel(state.followers)}</span>;

  if (mine) {
    return (
      <div className="flex items-center gap-3">
        {count}
        <Link href="/seguindo" className="text-sm font-semibold text-cyan-200 underline hover:text-white">
          Quem você segue
        </Link>
      </div>
    );
  }

  const following = Boolean(signedIn && state?.following);
  return (
    <div className="flex flex-col items-start gap-1">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => void toggle()}
          disabled={busy || (signedIn && !state)}
          aria-pressed={signedIn ? following : undefined}
          className={`rounded-full px-5 py-2 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:opacity-60 ${
            following ? "border border-white/20 bg-white/10 text-zinc-950 hover:bg-white/15" : "bg-brand-gradient text-zinc-950 hover:opacity-90"
          }`}
        >
          {following ? "Seguindo" : "Seguir"}
        </button>
        {count}
      </div>
      {error && (
        <p role="alert" className="text-sm text-rose-300">
          Não deu para seguir agora. Tente de novo.
        </p>
      )}
    </div>
  );
}
