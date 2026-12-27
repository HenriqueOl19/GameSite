import "server-only";
import { unstable_cache } from "next/cache";
import { shareInFlight } from "@/lib/util/emAndamento";

const DEEPL_URL = "https://api-free.deepl.com/v2/translate";
const TIMEOUT_MS = 4000;
/** Uma tradução fica guardada por 30 dias. A chave do cache é o texto original. */
const TRANSLATION_TTL = 2592000;

/** Chama o DeepL. Qualquer falha lança erro, para que o unstable_cache não a guarde. */
async function translateWithDeepl(text: string): Promise<string> {
  const res = await fetch(DEEPL_URL, {
    method: "POST",
    headers: {
      Authorization: `DeepL-Auth-Key ${process.env.DEEPL_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text: [text], source_lang: "EN", target_lang: "PT-BR" }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`DeepL respondeu ${res.status}`);
  const data = (await res.json()) as { translations?: { text?: unknown }[] };
  const translated = data.translations?.[0]?.text;
  if (typeof translated !== "string" || translated.length === 0) throw new Error("DeepL não devolveu tradução");
  return translated;
}

// O título e o corpo da página pedem a mesma tradução ao mesmo tempo: os dois esperam uma só chamada.
const cachedTranslate = shareInFlight(
  unstable_cache(translateWithDeepl, ["deepl", "en-pt-br"], { revalidate: TRANSLATION_TTL }),
  (text: string) => text,
);

/**
 * Traduz o resumo para português. Sem chave configurada ou em qualquer falha do DeepL
 * (fora do ar, lento, limite do mês esgotado), devolve o texto original.
 */
export async function traduzirResumo(text: string): Promise<{ text: string; translated: boolean }> {
  if (!process.env.DEEPL_API_KEY) return { text, translated: false };
  try {
    return { text: await cachedTranslate(text), translated: true };
  } catch (error) {
    console.warn("Tradução do resumo falhou; mostrando o original.", error);
    return { text, translated: false };
  }
}
