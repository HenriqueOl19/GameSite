import Link from "next/link";

/** Link para o sorteio de um jogo (funciona sem JavaScript). */
export function SurpriseLink({ query = "", className = "" }: { query?: string; className?: string }) {
  return (
    <Link
      href={query ? `/surpresa?${query}` : "/surpresa"}
      rel="nofollow"
      prefetch={false}
      className={`inline-flex items-center gap-2 pixel-corners border border-cyan-300/40 bg-cyan-400/10 px-4 py-2 text-sm font-bold text-cyan-100 transition-colors hover:border-cyan-300/80 hover:bg-cyan-400/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 ${className}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <path d="M9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01" />
      </svg>
      Me surpreenda
    </Link>
  );
}
