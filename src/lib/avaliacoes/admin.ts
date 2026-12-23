/** Quem revisa o que foi denunciado: e-mails em ADMIN_EMAILS (vírgulas), só no ambiente. */
export function isAdmin(email: string, env: Record<string, string | undefined> = process.env): boolean {
  const me = email.trim().toLowerCase();
  if (!me) return false;
  return (env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(me);
}
