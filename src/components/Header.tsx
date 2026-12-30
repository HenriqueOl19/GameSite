import Link from "next/link";
import { AccountButton } from "./AccountButton";
import { SaveCrystal } from "./SaveCrystal";
import { MainNav } from "./MainNav";
import { MobileMenu } from "./MobileMenu";
import { NotificationBell } from "./NotificationBell";
import { SearchBox } from "./SearchBox";
import { iaDisponivel } from "@/lib/ia/buscaNatural";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-zinc-800 bg-zinc-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 md:gap-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 rounded-lg font-display text-xl font-extrabold tracking-tight text-white outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <SaveCrystal className="animate-crystal h-8 w-7 shrink-0 drop-shadow-[0_0_8px_rgb(255_179_71/0.55)]" />
          <span>
            Save<span className="text-brand-gradient">Point</span>
          </span>
        </Link>
        <MainNav />
        <div className="ml-auto flex min-w-0 flex-1 justify-end">
          <SearchBox ai={iaDisponivel()} />
        </div>
        <NotificationBell />
        <AccountButton />
        <MobileMenu />
      </div>
    </header>
  );
}
