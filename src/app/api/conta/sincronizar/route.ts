import { mergeDados } from "@/lib/conta/dados";
import { MAX_CONTA_LISTA, MAX_CONTA_VISTOS, parseContaItem, parseContaVisto, type ContaItem, type ContaVisto } from "@/lib/conta/itens";
import { json, readJson, withUser } from "@/lib/conta/rota";

const list = <T,>(v: unknown, parse: (x: unknown) => T | null, max: number): T[] =>
  (Array.isArray(v) ? v.slice(0, max) : []).flatMap((x) => parse(x) ?? []);

/** 1º login neste navegador: junta o que está no navegador à conta e devolve tudo. */
export async function POST(request: Request) {
  return withUser(request, async (user, db) => {
    const body = (await readJson(request)) as { lista?: unknown; vistos?: unknown } | null;
    const local = {
      lista: list<ContaItem>(body?.lista, parseContaItem, MAX_CONTA_LISTA),
      vistos: list<ContaVisto>(body?.vistos, parseContaVisto, MAX_CONTA_VISTOS),
    };
    return json(await mergeDados(db, user.id, local));
  });
}
