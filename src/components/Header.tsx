import Link from "next/link";
import { AccountButton } from "./AccountButton";
import { MainNav } from "./MainNav";
import { MobileMenu } from "./MobileMenu";
import { NotificationBell } from "./NotificationBell";
import { SearchBox } from "./SearchBox";

/** O cristal de save, que flutua de leve. */
function LogoIcon() {
  return (
    <svg viewBox="0 0 26 32" aria-hidden="true" className="animate-crystal h-8 w-7 shrink-0 drop-shadow-[0_0_8px_rgb(255_179_71/0.55)]">
      <path fill="#ffb347" d="M13 0 26 16 13 32 0 16Z" />
      <path fill="#ff8c42" d="M13 0v32L0 16Z" />
      <path fill="#ffd08a" d="M13 0 19.5 16 13 32 6.5 16Z" />
    </svg>
  );
}

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-zinc-800 bg-zinc-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 md:gap-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 rounded-lg font-display text-xl font-extrabold tracking-tight text-white outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <LogoIcon />
          <span>
            Save<span className="text-brand-gradient">Point</span>
          </span>
        </Link>
        <MainNav />
        <div className="ml-auto flex min-w-0 flex-1 justify-end">
          <SearchBox />
        </div>
        <NotificationBell />
        <AccountButton />
        <MobileMenu />
      </div>
    </header>
  );
}
