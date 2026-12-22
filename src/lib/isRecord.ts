/** Objeto simples (não nulo, não lista). Usado no navegador e no servidor. */
export const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
