import type { OfficialLink, StoreId } from "@/lib/catalog/types";

type IconKey = StoreId | OfficialLink["kind"];

// Desenhos próprios e simples (não são os logotipos oficiais): uma sacola para lojas de PC,
// um controle para lojas de console, um celular para lojas de celular, um globo e um balão.
const PATHS: Record<"bag" | "pad" | "phone" | "globe" | "chat", string> = {
  bag: "M6 8h12l-1 12H7L6 8zM9 8V6a3 3 0 0 1 6 0v2",
  pad: "M6 9h12a3 3 0 0 1 3 3v2a3 3 0 0 1-5 2l-1-1H9l-1 1a3 3 0 0 1-5-2v-2a3 3 0 0 1 3-3zM8 11v3M6.5 12.5h3M16 12h.01M18 13.5h.01",
  phone: "M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z",
  chat: "M4 5h16v11H9l-5 4V5zM9 10h.01M15 10h.01",
};

const ICON: Record<IconKey, keyof typeof PATHS> = {
  steam: "bag",
  epic: "bag",
  gog: "bag",
  itch: "bag",
  playstation: "pad",
  xbox: "pad",
  nintendo: "pad",
  "google-play": "phone",
  "app-store": "phone",
  site: "globe",
  discord: "chat",
};

export function ExternalLink({ icon, label, url, subtle }: { icon: IconKey; label: string; url: string; subtle?: boolean }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label} (abre em nova aba)`}
      className={`group flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 ${
        subtle
          ? "border-white/10 bg-transparent text-zinc-300 hover:border-white/25 hover:text-white"
          : "border-white/10 bg-white/5 text-zinc-100 hover:border-violet-400/60 hover:bg-violet-500/10"
      }`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0 text-cyan-300" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d={PATHS[ICON[icon]]} />
      </svg>
      <span>{label}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3 w-3 text-zinc-500 group-hover:text-zinc-300" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 17 17 7M9 7h8v8" />
      </svg>
    </a>
  );
}

