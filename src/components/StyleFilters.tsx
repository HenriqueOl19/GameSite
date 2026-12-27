import Link from "next/link";
import type { StyleSort } from "@/lib/catalog/catalog";
import { CLASS_IND_ORDER, FRIENDS_LABEL, MAX_HOURS, MIN_RATINGS, MIN_YEAR, maxYear, type FriendsMode, type SearchFilters } from "@/lib/catalog/filtros";
import { activeChips } from "@/lib/catalog/filtrosEstilo";
import { PLATFORM_FAMILIES, PLATFORM_LABEL, platformSlug } from "@/lib/catalog/platforms";
import { FilterPanel } from "./FilterPanel";

const field = "w-full rounded-lg border border-white/10 bg-zinc-900/80 px-3 py-2 text-sm text-zinc-100 focus-visible:outline-2 focus-visible:outline-cyan-300";
const label = "mb-1 block text-xs font-semibold text-zinc-400";

type Props = { styleName: string; basePath: string; sort: StyleSort; filters: SearchFilters; now: Date };

/** Filtros da página do estilo (formulário GET, funciona sem JavaScript) e as etiquetas dos filtros ativos. */
export function StyleFilters({ styleName, basePath, sort, filters: f, now }: Props) {
  const chips = activeChips(basePath, sort, f);
  return (
    <>
      <FilterPanel active={chips.length}>
        <form role="search" aria-label={`Filtrar jogos de ${styleName}`} method="get" action={basePath} className="mt-3 panel p-4 sm:mt-0 sm:p-5">
          <input type="hidden" name="ordem" value={sort} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="ef-plataforma" className={label}>Plataforma</label>
              <select id="ef-plataforma" name="plataforma" defaultValue={f.platform ? platformSlug(f.platform) : f.allPlatforms && f.mine.length > 0 ? "todas" : ""} className={field}>
                {f.mine.length > 0 && <option value="">Meus consoles</option>}
                <option value={f.mine.length > 0 ? "todas" : ""}>Todas</option>
                {PLATFORM_FAMILIES.map((p) => (
                  <option key={p} value={platformSlug(p)}>{PLATFORM_LABEL[p]}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="ef-de" className={label}>Ano de</label>
                <input id="ef-de" type="number" name="de" min={MIN_YEAR} max={maxYear(now)} defaultValue={f.from ?? ""} placeholder={String(MIN_YEAR)} className={field} />
              </div>
              <div>
                <label htmlFor="ef-ate" className={label}>Ano até</label>
                <input id="ef-ate" type="number" name="ate" min={MIN_YEAR} max={maxYear(now)} defaultValue={f.to ?? ""} placeholder={String(now.getUTCFullYear())} className={field} />
              </div>
            </div>
            <div>
              <label htmlFor="ef-nota" className={label}>Nota mínima</label>
              <select id="ef-nota" name="nota" defaultValue={f.minRating ?? ""} className={field}>
                <option value="">Qualquer</option>
                {MIN_RATINGS.map((n) => (
                  <option key={n} value={n}>{n}+</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ef-classificacao" className={label}>Classificação até</label>
              <select id="ef-classificacao" name="classificacao" defaultValue={f.maxAge ?? ""} className={field}>
                <option value="">Qualquer</option>
                {CLASS_IND_ORDER.map((c) => (
                  <option key={c} value={c}>{c === "L" ? "Livre" : `${c} anos`}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ef-amigos" className={label}>Com amigos</label>
              <select id="ef-amigos" name="amigos" defaultValue={f.friends ?? ""} className={field}>
                <option value="">Qualquer</option>
                {(Object.keys(FRIENDS_LABEL) as FriendsMode[]).map((m) => (
                  <option key={m} value={m}>{FRIENDS_LABEL[m]}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ef-duracao" className={label}>Duração</label>
              <select id="ef-duracao" name="duracao" defaultValue={f.maxHours ?? ""} className={field}>
                <option value="">Qualquer</option>
                {MAX_HOURS.map((h) => (
                  <option key={h} value={h}>Até {h} h</option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-zinc-200">
              <input type="checkbox" name="pt" value="1" defaultChecked={f.portuguese} className="h-4 w-4 accent-violet-500" />
              Com português (interface, legenda ou áudio)
            </label>
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-zinc-200">
              <input type="checkbox" name="gp" value="1" defaultChecked={f.gamePass} className="h-4 w-4 accent-violet-500" />
              Incluso no Game Pass
            </label>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="submit" className="bg-brand-gradient rounded-full px-5 py-2 text-sm font-bold text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
              Aplicar filtros
            </button>
            {chips.length > 0 && (
              <Link href={`${basePath}?ordem=${sort}${f.mine.length > 0 ? "&plataforma=todas" : ""}`} className="text-sm font-semibold text-zinc-300 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300">
                Limpar filtros
              </Link>
            )}
          </div>
        </form>
      </FilterPanel>
      {chips.length > 0 && (
        <ul aria-label="Filtros ativos" className="mt-4 flex flex-wrap gap-2">
          {chips.map((c) => (
            <li key={c.label}>
              <Link
                href={c.href}
                aria-label={`Tirar filtro: ${c.label}`}
                className="inline-flex items-center gap-1.5 pixel-corners border border-violet-400/40 bg-violet-500/10 px-3 py-1 text-sm text-violet-100 hover:bg-violet-500/20 focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                {c.label}
                <span aria-hidden="true" className="text-violet-300">✕</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

