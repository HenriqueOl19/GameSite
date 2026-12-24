import type { ListStatus } from "@/lib/comunidade/perfil";

export const GROUP_MAX = 24;

export type SideItem = { slug: string; name: string; coverUrl: string | null; status: ListStatus; stars?: number };
export type CompareGame = { slug: string; name: string; coverUrl: string | null };
export type RatingPair = CompareGame & { mine: number; theirs: number };
export type CompareResult = {
  /** Jogos que estão nas duas listas, em qualquer estado. */
  common: number;
  bothFinished: CompareGame[];
  theyFinishedYouWant: CompareGame[];
  youFinishedTheyWant: CompareGame[];
  bothPlaying: CompareGame[];
  ratings: RatingPair[];
};

const WANT = new Set<ListStatus>(["quero", "desejo"]);
const game = (i: SideItem): CompareGame => ({ slug: i.slug, name: i.name, coverUrl: i.coverUrl });

/** Compara a minha lista com a de outra pessoa, na ordem da minha lista. */
export function compareLists(mine: SideItem[], theirs: SideItem[]): CompareResult {
  const other = new Map(theirs.map((i) => [i.slug, i]));
  const pairs = mine.flatMap((m) => {
    const t = other.get(m.slug);
    return t ? [{ m, t }] : [];
  });
  const pick = (test: (m: SideItem, t: SideItem) => boolean) => pairs.filter(({ m, t }) => test(m, t)).slice(0, GROUP_MAX).map(({ m }) => game(m));
  return {
    common: pairs.length,
    bothFinished: pick((m, t) => m.status === "zerei" && t.status === "zerei"),
    theyFinishedYouWant: pick((m, t) => t.status === "zerei" && WANT.has(m.status)),
    youFinishedTheyWant: pick((m, t) => m.status === "zerei" && WANT.has(t.status)),
    bothPlaying: pick((m, t) => m.status === "jogando" && t.status === "jogando"),
    ratings: pairs
      .filter(({ m, t }) => m.stars !== undefined && t.stars !== undefined)
      .slice(0, GROUP_MAX)
      .map(({ m, t }) => ({ ...game(m), mine: m.stars!, theirs: t.stars! })),
  };
}
