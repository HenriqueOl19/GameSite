import type { Db } from "@/lib/conta/dados";
import { parseGoals, type Goals } from "./validar";

export type GoalSettings = { goals: Goals; showGoal: boolean };

export async function getGoals(db: Db, userId: string): Promise<GoalSettings> {
  const [goals, settings] = await Promise.all([
    db.query<{ year: number; target: number }>(`select year, target from user_goals where user_id = $1 order by year`, [userId]),
    db.query<{ show_goal: boolean }>(`select show_goal from profile_settings where user_id = $1`, [userId]),
  ]);
  const out: Goals = {};
  for (const r of goals.rows) out[Number(r.year)] = Number(r.target);
  return { goals: out, showGoal: settings.rows[0]?.show_goal ?? false };
}

/** Define (ou, com null, apaga) a meta de um ano. */
export async function setGoalDb(db: Db, userId: string, year: number, target: number | null): Promise<void> {
  if (target === null) {
    await db.query(`delete from user_goals where user_id = $1 and year = $2`, [userId, year]);
    return;
  }
  await db.query(
    `insert into user_goals (user_id, year, target) values ($1, $2, $3) on conflict (user_id, year) do update set target = excluded.target`,
    [userId, year, target],
  );
}

export async function setShowGoal(db: Db, userId: string, on: boolean): Promise<void> {
  await db.query(
    `insert into profile_settings (user_id, show_goal) values ($1, $2) on conflict (user_id) do update set show_goal = excluded.show_goal`,
    [userId, on],
  );
}

/** Primeiro login neste navegador: a meta da conta vence; anos que só o navegador tem sobem. */
export async function mergeGoals(db: Db, userId: string, local: Goals): Promise<GoalSettings> {
  const rows = Object.entries(parseGoals(local)).map(([year, target]) => ({ year: Number(year), target }));
  if (rows.length > 0) {
    await db.query(
      `insert into user_goals (user_id, year, target)
       select $1, x.year, x.target from jsonb_to_recordset($2::jsonb) as x(year int, target int)
       on conflict (user_id, year) do nothing`,
      [userId, JSON.stringify(rows)],
    );
  }
  return getGoals(db, userId);
}
