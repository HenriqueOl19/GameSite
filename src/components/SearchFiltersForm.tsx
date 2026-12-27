import Link from "next/link";
import { CLASS_IND_ORDER, MAX_HOURS, MIN_RATINGS, MIN_YEAR, maxYear, type SearchFilters, FRIENDS_LABEL, type FriendsMode } from "@/lib/catalog/filtros";
import { PLATFORM_FAMILIES, PLATFORM_LABEL, platformSlug } from "@/lib/catalog/platforms";
import { STYLES } from "@/lib/catalog/styles";
import type { StyleSource } from "@/lib/catalog/types";

const GROUPS: { source: StyleSource; label: string }[] = [
  { source: "genre", label: "Gêneros" },
  { source: "theme", label: "Temas" },
  { source: "keyword", label: "Estilos" },
];

const SORT_LABEL = { populares: "Mais populares", nota: "Melhor nota", recentes: "Mais recentes" } as const;

const field = "w-full rounded-lg border border-white/10 bg-zinc-900/80 px-3 py-2 text-sm text-zinc-100 focus-visible:outline-2 focus-visible:outline-cyan-300 disabled:opacity-50";
const label = "mb-1 block text-xs font-semibold uppercase tracking-wider text-zinc-400";

/** Formulário GET da busca (funciona sem JavaScript). Os valores vêm da URL. */
export function SearchFiltersForm({ filters, now }: { filters: SearchFilters; now: Date }) {
  const f = filters;
  return (
    <form role="search" aria-label="Filtros da busca" method="get" action="/busca" className="mt-6 panel p-4 sm:p-5">
      <div>
        <label htmlFor="f-q" className={label}>Nome do jogo</label>
        <input id="f-q" type="search" name="q" defaultValue={f.q} placeholder="Ex.: Zelda, Hades…" className={field} />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="f-plataforma" className={label}>Plataforma</label>
          <select id="f-plataforma" name="plataforma" defaultValue={f.platform ? platformSlug(f.platform) : f.allPlatforms && f.mine.length > 0 ? "todas" : ""} className={field}>
            {f.mine.length > 0 && <option value="">Meus consoles</option>}
            <option value={f.mine.length > 0 ? "todas" : ""}>Todas</option>
            {PLATFORM_FAMILIES.map((p) => (
              <option key={p} value={platformSlug(p)}>{PLATFORM_LABEL[p]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-estilo" className={label}>Estilo</label>
          <select id="f-estilo" name="estilo" defaultValue={f.style?.slug ?? ""} className={field}>
            <option value="">Todos</option>
            {GROUPS.map((g) => (
              <optgroup key={g.source} label={g.label}>
                {STYLES.filter((s) => s.source === g.source)
                  .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
                  .map((s) => (
                    <option key={s.slug} value={s.slug}>{s.name}</option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="f-de" className={label}>Ano de</label>
            <input id="f-de" type="number" name="de" min={MIN_YEAR} max={maxYear(now)} defaultValue={f.from ?? ""} className={field} />
          </div>
          <div>
            <label htmlFor="f-ate" className={label}>Ano até</label>
            <input id="f-ate" type="number" name="ate" min={MIN_YEAR} max={maxYear(now)} defaultValue={f.to ?? ""} className={field} />
          </div>
        </div>
        <div>
          <label htmlFor="f-nota" className={label}>Nota mínima</label>
          <select id="f-nota" name="nota" defaultValue={f.minRating ?? ""} className={field}>
            <option value="">Qualquer</option>
            {MIN_RATINGS.map((n) => (
              <option key={n} value={n}>{n}+</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-classificacao" className={label}>Classificação até</label>
          <select id="f-classificacao" name="classificacao" defaultValue={f.maxAge ?? ""} className={field}>
            <option value="">Qualquer</option>
            {CLASS_IND_ORDER.map((c) => (
              <option key={c} value={c}>{c === "L" ? "Livre" : `${c} anos`}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-ordem" className={label}>Ordenar</label>
          <select id="f-ordem" name="ordem" defaultValue={f.sort} disabled={f.q !== ""} aria-describedby={f.q ? "f-ordem-dica" : undefined} className={field}>
            {(Object.keys(SORT_LABEL) as (keyof typeof SORT_LABEL)[]).map((s) => (
              <option key={s} value={s}>{SORT_LABEL[s]}</option>
            ))}
          </select>
          {/* Um seletor desativado não é enviado: o campo oculto guarda a ordem para quando o texto sair. */}
          {f.q && <input type="hidden" name="ordem" value={f.sort} />}
          {f.q && <p id="f-ordem-dica" className="mt-1 text-xs text-zinc-500">Com texto, a ordem é por relevância</p>}
        </div>
        <div>
          <label htmlFor="f-amigos" className={label}>Com amigos</label>
          <select id="f-amigos" name="amigos" defaultValue={f.friends ?? ""} className={field}>
            <option value="">Qualquer</option>
            {(Object.keys(FRIENDS_LABEL) as FriendsMode[]).map((m) => (
              <option key={m} value={m}>{FRIENDS_LABEL[m]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-duracao" className={label}>Duração</label>
          <select id="f-duracao" name="duracao" defaultValue={f.maxHours ?? ""} className={field}>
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
          Buscar
        </button>
        <Link href={f.mine.length > 0 ? "/busca?plataforma=todas" : "/busca"} className="text-sm font-semibold text-zinc-300 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300">
          Limpar filtros
        </Link>
      </div>
    </form>
  );
}
