const MAX = 200;

/** Texto curto para a prévia do link (redes sociais, WhatsApp): até 200 caracteres, sem cortar palavra. */
export function previewDescription(summary: string | null, name: string): string {
  const text = summary?.replace(/\s+/g, " ").trim();
  if (!text) return `Veja notas, plataformas e onde jogar ${name} no SavePoint.`;
  if (text.length <= MAX) return text;
  const cut = text.slice(0, MAX - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:]+$/, "")}…`;
}
