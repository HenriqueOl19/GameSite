/** Textos da página "Jogos parecidos com X". */

/** Gêneros que o jogo sugerido divide com o de origem, na ordem do de origem (até 3). */
export function sharedGenres(source: string[], other: string[]): string[] {
  const set = new Set(other);
  return source.filter((g) => set.has(g)).slice(0, 3);
}

/** "A, B e C". */
export function joinPt(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} e ${items[items.length - 1]}`;
}

/** Parágrafo de abertura (também vira a descrição para o Google). */
export function similarIntro(game: { name: string; year: number | null; genres: string[] }, count: number): string {
  const year = game.year !== null ? ` (${game.year})` : "";
  const style = game.genres.length > 0 ? ` de ${joinPt(game.genres.slice(0, 2))}` : "";
  const games = count === 1 ? "1 jogo" : `${count} jogos`;
  return `Curtiu ${game.name}${year}? Separamos ${games} com a mesma pegada${style}, com nota, o que eles têm em comum e o preço de hoje nas lojas brasileiras.`;
}
