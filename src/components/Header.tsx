import Link from "next/link";
import { getStyle, HOME_STYLE_SLUGS } from "@/lib/catalog/styles";
import { SearchBox } from "./SearchBox";

const shortcuts = HOME_STYLE_SLUGS.flatMap((slug) => {
  const style = getStyle(slug);
  return style ? [style] : [];
});

function LogoIcon() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className="h-8 w-8 shrink-0">
      <defs>
        <linearGradient id="logo-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <path
        fill="url(#logo-grad)"
        d="M9.5 8h13a6.5 6.5 0 0 1 6.4 5.4l1.3 7.6a3.9 3.9 0 0 1-6.8 3.2L20.6 21h-9.2l-2.8 3.2a3.9 3.9 0 0 1-6.8-3.2l1.3-7.6A6.5 6.5 0 0 1 9.5 8Z"
      />
      <path fill="#09090b" d="M10 12.5h2v2h2v2h-2v2h-2v-2H8v-2h2z" />
      <circle cx="21" cy="14" r="1.4" fill="#09090b" />
      <circle cx="23.6" cy="17" r="1.4" fill="#09090b" />
    </svg>
  );
}

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-zinc-950/90 shadow-lg shadow-black/40 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 pt-3">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 rounded-lg font-display text-xl font-bold tracking-tight text-white outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <LogoIcon />
          <span>
            Game<span className="text-brand-gradient">Site</span>
          </span>
        </Link>
        <div className="ml-auto flex w-full justify-end">
          <SearchBox />
        </div>
      </div>
      <nav aria-label="Estilos" className="mx-auto max-w-6xl px-4">
        <ul className="no-scrollbar flex gap-2 overflow-x-auto py-2.5">
          {shortcuts.map((style) => (
            <li key={style.slug} className="shrink-0">
              <Link
                href={`/estilo/${style.slug}`}
                className="block rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-zinc-300 transition hover:border-violet-400/60 hover:bg-violet-500/10 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-400"
              >
                {style.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
