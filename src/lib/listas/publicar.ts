import "server-only";
import { revalidatePath } from "next/cache";
import { fail } from "@/lib/forum/publicar";
import { ModerationUnavailable, moderate } from "@/lib/moderacao/openai";
import type { ListInput } from "./dados";
import { moderationText, parseListInput } from "./validar";

type Checked = { ok: true; value: ListInput } | { ok: false; response: Response };

/** Formato + regras + moderação da OpenAI (título, descrição e comentários numa chamada). */
export async function verifyList(raw: unknown): Promise<Checked> {
  const parsed = parseListInput(raw);
  if (!parsed.ok) return { ok: false, response: fail(400, "regra", parsed.message) };
  try {
    if ((await moderate(moderationText(parsed.value))) === "flagged")
      return { ok: false, response: fail(422, "moderacao", "Sua lista foi barrada por conter conteúdo ofensivo ou perigoso. Reescreva sem isso.") };
  } catch (err) {
    if (err instanceof ModerationUnavailable) return { ok: false, response: fail(503, "verificacao", "Não deu para verificar agora. Tente em alguns minutos.") };
    throw err;
  }
  return { ok: true, value: parsed.value };
}

/** As páginas prontas das listas se refazem na próxima visita. */
export function refreshListPages(): void {
  revalidatePath("/listas");
  revalidatePath("/listas/[id]", "page");
}
