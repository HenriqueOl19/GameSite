/** Remove os caracteres que quebrariam uma string Apicalypse ("..."). */
export function escapeApicalypse(s: string): string {
  return s.replace(/["\\]/g, "").trim();
}
