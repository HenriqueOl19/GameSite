import { shortName } from "@/lib/avaliacoes/nome";

const CODE = /^[a-z0-9]{1,8}$/;

/** Endereço público do perfil: "ana-s-abc123xy" (nome curto em slug + 8 primeiros caracteres do id). */
export function profileHandle(name: string | null, userId: string): string {
  const slug = shortName(name ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const base = slug && (name ?? "").trim() ? slug : "jogador";
  return `${base}-${userId.slice(0, 8).toLowerCase()}`;
}

/** O código no fim do handle (a parte do nome é só enfeite), ou null se não for válido. */
export function handleCode(handle: string): string | null {
  const code = handle.slice(handle.lastIndexOf("-") + 1);
  return CODE.test(code) ? code : null;
}
