import type { Db } from "@/lib/conta/dados";

export type NoticeKind = "alvo" | "resposta" | "solucao" | "topico" | "lancamento" | "clube" | "seguidor" | "gosto";
/** `key` evita repetir o mesmo aviso para a mesma pessoa (ex.: "resposta:12"). */
export type NoticeInput = { kind: NoticeKind; key: string; text: string; href: string; image?: string | null };
export type Notice = { id: number; kind: NoticeKind; text: string; href: string; image: string | null; createdAt: number; read: boolean };

export const NOTICE_DAYS = 90;

type Row = { id: string | number; kind: NoticeKind; text: string; href: string; image: string | null; created_at: Date | string; read_at: Date | string | null };

export async function notify(db: Db, userId: string, n: NoticeInput): Promise<number> {
  return notifyMany(db, [userId], n);
}

/** Um aviso igual para várias pessoas; quem já tem a mesma chave não recebe de novo. Devolve quantos entraram. */
export async function notifyMany(db: Db, userIds: string[], n: NoticeInput): Promise<number> {
  const ids = [...new Set(userIds)];
  if (ids.length === 0) return 0;
  const r = await db.query(
    `insert into notifications (user_id, kind, dedupe_key, text, href, image)
     select u, $2, $3, $4, $5, $6 from unnest($1::text[]) as u
     on conflict (user_id, dedupe_key) do nothing returning id`,
    [ids, n.kind, n.key, n.text, n.href, n.image ?? null],
  );
  return r.rows.length;
}

export async function listNotices(db: Db, userId: string, limit: number): Promise<{ items: Notice[]; unread: number }> {
  const [rows, count] = await Promise.all([
    db.query<Row>(
      `select id, kind, text, href, image, created_at, read_at from notifications where user_id = $1 order by id desc limit $2`,
      [userId, limit],
    ),
    db.query<{ n: number }>(`select count(*)::int as n from notifications where user_id = $1 and read_at is null`, [userId]),
  ]);
  return {
    items: rows.rows.map((r) => ({
      id: Number(r.id),
      kind: r.kind,
      text: r.text,
      href: r.href,
      image: r.image,
      createdAt: new Date(r.created_at).getTime(),
      read: r.read_at !== null,
    })),
    unread: count.rows[0]?.n ?? 0,
  };
}

/** Marca um aviso (id) ou todos como lidos. */
export async function markRead(db: Db, userId: string, id?: number): Promise<void> {
  if (id === undefined) await db.query(`update notifications set read_at = now() where user_id = $1 and read_at is null`, [userId]);
  else await db.query(`update notifications set read_at = now() where user_id = $1 and id = $2 and read_at is null`, [userId, id]);
}

export async function pruneNotices(db: Db): Promise<number> {
  const r = await db.query<{ id: string }>(`delete from notifications where created_at < now() - make_interval(days => $1) returning id`, [NOTICE_DAYS]);
  return r.rows.length;
}
