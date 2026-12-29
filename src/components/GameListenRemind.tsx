import { googleCalendarUrl, soundtrackLinks, type ReleaseDay } from "@/lib/catalog/lembrete";

const chip =
  "inline-flex items-center gap-2 pixel-corners bg-zinc-800 px-3 py-1.5 text-sm font-bold text-zinc-100 transition hover:bg-cyan-400 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400";

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm7 8v4m-2-2h4" />
    </svg>
  );
}

function NoteIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm11-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" />
    </svg>
  );
}

/** Lembrete do lançamento: evento no Google Agenda ou arquivo para o calendário do celular. */
export function ReleaseReminder({ game, day, site }: { game: { slug: string; name: string }; day: ReleaseDay; site: string }) {
  return (
    <div role="group" aria-labelledby="lembrete-titulo" className="mt-5 flex flex-wrap items-center gap-2">
      <span id="lembrete-titulo" className="mr-1 text-sm text-zinc-300">
        Lembrar do lançamento
      </span>
      <a href={googleCalendarUrl(game, day, site)} target="_blank" rel="noopener noreferrer" className={chip}>
        <CalendarIcon />
        Google Agenda
      </a>
      <a href={`/jogo/${game.slug}/lembrete`} download className={chip}>
        <CalendarIcon />
        Calendário do celular
      </a>
    </div>
  );
}

/** Busca da trilha sonora do jogo (sem conta nem afiliado). */
export function SoundtrackLinks({ name }: { name: string }) {
  return (
    <div role="group" aria-labelledby="trilha-titulo" className="mt-4">
      <p id="trilha-titulo" className="mb-2 text-sm text-zinc-300">
        Ouvir a trilha sonora
      </p>
      <div className="flex flex-wrap gap-2">
        {soundtrackLinks(name).map((link) => (
          <a key={link.label} href={link.url} target="_blank" rel="noopener noreferrer" className={chip}>
            <NoteIcon />
            {link.label}
          </a>
        ))}
      </div>
    </div>
  );
}
