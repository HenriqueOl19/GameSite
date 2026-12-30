import "server-only";
import { unstable_cache } from "next/cache";
import { CLASS_IND_ORDER, FRIENDS_LABEL, MAX_HOURS, MIN_RATINGS, SEARCH_SORTS, filtersToParams, parseFilters } from "@/lib/catalog/filtros";
import { PLATFORM_FAMILIES, platformSlug } from "@/lib/catalog/platforms";
import { STYLES } from "@/lib/catalog/styles";

/**
 * Busca em linguagem natural: a IA do Google (Gemini, cota gratuita) lê o pedido da pessoa
 * ("jogo curto e cooperativo pra jogar no Switch") e devolve os filtros que a busca já tem.
 * Só o texto do pedido vai para o Google: nada da conta, da lista ou do aparelho.
 */

export const PEDIDO_MAX = 200;
export const PEDIDOS_POR_MINUTO = 6;
const ENTENDI_MAX = 200;
const TIMEOUT_MS = 7000;
const RETRY_MS = 400;
/** Um pedido igual fica guardado por 30 dias: a IA só é chamada uma vez para ele. */
const CACHE_TTL = 2592000;
const DEFAULT_MODEL = "gemini-3.5-flash-lite";

export type Interpretacao = { ok: true; entendi: string; params: string } | { ok: false; motivo: "vazio" | "limite" | "indisponivel" };

/** Uma linha só, sem espaços repetidos nem caracteres de controle, até PEDIDO_MAX. */
export function cleanPedido(raw: string | string[] | undefined): string {
  const v = Array.isArray(raw) ? raw[0] : raw;
  return (v ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, PEDIDO_MAX);
}

const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * Palavras que nunca são nome de jogo: plataformas, estilos de uma palavra e termos de pedido.
 * O modelo leve às vezes joga essas palavras (ou o pedido inteiro) no texto livre, e aí nada é encontrado.
 */
const NAO_E_NOME = new Set([
  ...PLATFORM_FAMILIES.map(platformSlug),
  ...STYLES.flatMap((s) => [s.slug, s.name]).map(semAcento).filter((w) => !/[\s/]/.test(w)),
  ..."playstation ps4 ps5 switch steam celular android iphone jogo jogos game games anos decada curto curtos longo coop online amigo amigos multiplayer portugues dublado legendado gratis".split(" "),
]);
const Q_MAX_PALAVRAS = 6;

function textoLivreValido(q: string): boolean {
  const palavras = semAcento(q).split(/[^a-z0-9-]+/).filter(Boolean);
  return palavras.length > 0 && palavras.length <= Q_MAX_PALAVRAS && !palavras.some((w) => NAO_E_NOME.has(w));
}

/** Valida a resposta da IA: só valores que os filtros conhecem entram; sem explicação, não vale. */
export function aiToParams(raw: unknown): { entendi: string; params: string } | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const entendi = typeof r.entendi === "string" ? r.entendi.replace(/\s+/g, " ").trim().slice(0, ENTENDI_MAX) : "";
  if (!entendi) return null;
  const params: Record<string, string> = {};
  for (const key of ["q", "plataforma", "estilo", "amigos", "classificacao", "ordem"]) {
    if (typeof r[key] === "string") params[key] = r[key] as string;
  }
  for (const key of ["de", "ate", "nota", "duracao"]) {
    if (typeof r[key] === "number" && Number.isInteger(r[key])) params[key] = String(r[key]);
  }
  if (params.q && !textoLivreValido(params.q)) delete params.q;
  if (r.pt === true) params.pt = "1";
  if (r.gp === true) params.gp = "1";
  return { entendi, params: filtersToParams(parseFilters(params)) };
}

const STYLE_LIST = STYLES.map((s) => `${s.slug} (${s.name})`).join(", ");

const INSTRUCOES = `Você ajuda a buscar jogos num catálogo em português do Brasil.
Transforme o pedido da pessoa em filtros. Use SÓ os valores permitidos e deixe de fora o que o pedido não diz.
- plataforma: ${PLATFORM_FAMILIES.map(platformSlug).join(", ")} (Switch = nintendo; PS4/PS5 = playstation; Steam = pc).
- estilo: um só, o que mais combina: ${STYLE_LIST}.
- amigos: coop (cooperativo), sofa (mesmo sofá, local ou tela dividida), online.
- duracao: ${MAX_HOURS.join(", ")} (máximo de horas para zerar a história; "curto" = 10).
- nota: ${MIN_RATINGS.join(", ")} (nota mínima; "bem avaliado" = 80).
- de / ate: anos de lançamento (ex.: "dos anos 90" = de 1990 ate 1999; "recente" = de ${new Date().getUTCFullYear() - 2}).
- classificacao: ${CLASS_IND_ORDER.join(", ")} (idade máxima; "para criança" = 10).
- pt: true se pedir português/dublado/legendado.
- gp: true se pedir Game Pass.
- ordem: ${SEARCH_SORTS.join(", ")} (só se o pedido falar de ordem, ex.: "os melhores" = nota, "lançamentos" = recentes).
- q: SÓ o nome de um jogo ou série que a pessoa citou (ex.: "Zelda"). Quase sempre fica vazio. Nunca ponha em q plataforma, estilo, gênero, ano ou o próprio pedido. "Parecido com X" NÃO é q: escolha o estilo de X.
- Se o pedido citar ano ou década, preencha de e ate.
- entendi: uma frase curta em português explicando o que você vai buscar, começando com "Jogos".
Exemplos:
- "corrida pra jogar no sofá com os amigos no ps5" = plataforma playstation, estilo corrida, amigos sofa.
- "metroidvania curto dos anos 2000" = estilo metroidvania, duracao 10, de 2000, ate 2009.
- "estratégia com legenda em português pro pc, os melhores" = plataforma pc, estilo estrategia, pt true, ordem nota.
Se o pedido não for sobre jogos, devolva só entendi explicando que não entendeu.`;

const SCHEMA = {
  type: "OBJECT",
  properties: {
    entendi: { type: "STRING" },
    q: { type: "STRING" },
    plataforma: { type: "STRING", enum: PLATFORM_FAMILIES.map(platformSlug) },
    estilo: { type: "STRING", enum: STYLES.map((s) => s.slug) },
    amigos: { type: "STRING", enum: Object.keys(FRIENDS_LABEL) },
    duracao: { type: "INTEGER" },
    nota: { type: "INTEGER" },
    de: { type: "INTEGER" },
    ate: { type: "INTEGER" },
    classificacao: { type: "STRING", enum: CLASS_IND_ORDER },
    pt: { type: "BOOLEAN" },
    gp: { type: "BOOLEAN" },
    ordem: { type: "STRING", enum: SEARCH_SORTS },
  },
  required: ["entendi"],
};

/** Chama o Gemini. Qualquer falha lança erro, para que o unstable_cache não a guarde. */
async function askGemini(pedido: string): Promise<{ entendi: string; params: string }> {
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const chamar = () => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": process.env.GEMINI_API_KEY ?? "", "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: INSTRUCOES }] },
      contents: [{ role: "user", parts: [{ text: pedido }] }],
      generationConfig: { responseMimeType: "application/json", responseSchema: SCHEMA, temperature: 0 },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  let res = await chamar();
  // 5xx = modelo sobrecarregado no momento: vale uma segunda tentativa. 429 (cota) não.
  if (res.status >= 500) {
    await new Promise((r) => setTimeout(r, RETRY_MS));
    res = await chamar();
  }
  if (!res.ok) throw new Error(`Gemini respondeu ${res.status}`);
  const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: unknown }[] } }[] };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof text !== "string") throw new Error("Gemini não devolveu texto");
  const parsed = aiToParams(JSON.parse(text));
  if (!parsed) throw new Error("Resposta do Gemini fora do formato");
  return parsed;
}

const cachedAsk = unstable_cache(askGemini, ["busca-natural", "v3"], { revalidate: CACHE_TTL });

// Limite por pessoa (por IP), em memória: protege a cota gratuita de quem aperta Enter sem parar.
const recentes = new Map<string, number[]>();
function passouDoLimite(ip: string, now: number): boolean {
  if (recentes.size > 5000) recentes.clear();
  const lista = (recentes.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (lista.length >= PEDIDOS_POR_MINUTO) {
    recentes.set(ip, lista);
    return true;
  }
  lista.push(now);
  recentes.set(ip, lista);
  return false;
}

/** A busca com IA só aparece com a chave do Gemini configurada. */
export function iaDisponivel(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

/** Interpreta o pedido. Sem chave, no limite ou em qualquer falha do Gemini, a busca volta a ser a normal. */
export async function interpretarPedido(raw: string, ip: string): Promise<Interpretacao> {
  const pedido = cleanPedido(raw).toLowerCase();
  if (!pedido) return { ok: false, motivo: "vazio" };
  if (!process.env.GEMINI_API_KEY) return { ok: false, motivo: "indisponivel" };
  if (passouDoLimite(ip, Date.now())) return { ok: false, motivo: "limite" };
  try {
    return { ok: true, ...(await cachedAsk(pedido)) };
  } catch (error) {
    console.warn("Busca com IA falhou; voltando para a busca normal.", error);
    return { ok: false, motivo: "indisponivel" };
  }
}
