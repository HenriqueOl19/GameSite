"use client";

import { signInWith } from "@/lib/browser/authClient";
import type { Provider } from "@/lib/conta/config";
import { PROVIDER_LABEL } from "@/lib/conta/config";
import { ProviderIcon } from "../ProviderIcon";

/** "Entre para participar." com os botões de entrar. */
export function SignInPrompt({ providers, text = "Entre para participar." }: { providers: Provider[]; text?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-sm text-zinc-300">{text}</p>
      {providers.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => void signInWith(p)}
          className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-sm font-semibold text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-cyan-300"
        >
          <ProviderIcon provider={p} />
          Entrar com {PROVIDER_LABEL[p]}
        </button>
      ))}
    </div>
  );
}
