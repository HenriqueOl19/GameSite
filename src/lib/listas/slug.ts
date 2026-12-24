/** Pedaço do endereço da lista a partir do título: "Metroidvanias curtos!" → "metroidvanias-curtos". */
export function titleSlug(title: string): string {
  const s = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return s || "lista";
}

/** Endereço público: /listas/123-metroidvanias-curtos */
export const listPath = (id: number, title: string) => `/listas/${id}-${titleSlug(title)}`;

/** O id no começo do segmento "123-metroidvanias-curtos", ou null. */
export function listIdOf(segment: string): number | null {
  const m = /^(\d{1,15})(?:-|$)/.exec(segment);
  const n = m ? Number(m[1]) : NaN;
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}
