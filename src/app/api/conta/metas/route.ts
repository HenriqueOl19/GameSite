import { isRecord } from "@/lib/isRecord";
import { json, readJson, withUser } from "@/lib/conta/rota";
import { getGoals, mergeGoals, setGoalDb, setShowGoal } from "@/lib/metas/dados";
import { parseGoals, validGoal, validYear } from "@/lib/metas/validar";

/** Metas do ano de quem está conectado: { goals: {ano: jogos}, showGoal }. */
export async function GET(request: Request) {
  return withUser(request, async (user, db) => json(await getGoals(db, user.id)));
}

/** { year, target } troca a meta (target null apaga); { showGoal } liga/desliga a meta no perfil público. */
export async function PUT(request: Request) {
  return withUser(request, async (user, db) => {
    const v = await readJson(request);
    if (!isRecord(v)) return json({ error: "inválido" }, 400);
    if (typeof v.showGoal === "boolean") {
      await setShowGoal(db, user.id, v.showGoal);
      return json({ showGoal: v.showGoal });
    }
    if (!validYear(v.year) || (v.target !== null && !validGoal(v.target))) return json({ error: "inválido" }, 400);
    await setGoalDb(db, user.id, v.year, v.target as number | null);
    return json({ year: v.year, target: v.target });
  });
}

/** Primeiro login neste navegador: junta as metas guardadas aqui com as da conta. */
export async function POST(request: Request) {
  return withUser(request, async (user, db) => {
    const v = await readJson(request);
    if (!isRecord(v)) return json({ error: "inválido" }, 400);
    return json(await mergeGoals(db, user.id, parseGoals(v.goals)));
  });
}
