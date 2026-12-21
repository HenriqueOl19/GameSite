import Link from "next/link";
import { SearchBox } from "./SearchBox";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-white/5 bg-zinc-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <Link href="/" className="shrink-0 text-lg font-bold tracking-tight text-white">
          Game<span className="text-violet-400">Site</span>
        </Link>
        <div className="ml-auto flex w-full justify-end">
          <SearchBox />
        </div>
      </div>
    </header>
  );
}
