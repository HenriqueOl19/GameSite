import { beforeEach, describe, expect, it } from "vitest";
import type { GameSummary } from "@/lib/catalog/types";
import type { Db } from "@/lib/conta/dados";
import { testDb } from "@/lib/comunidade/__tests__/setup";
import { castVote, clubHistory, ensureClub, getClubPage, getMyClub, joinClub, replaceCandidate, voteResults } from "../dados";

let db: Db;
const g = (i: number, genre: string, rating = 85): GameSummary => ({ id: i, slug: `j${i}`, name: `Jogo ${i}`, coverUrl: null, year: 2020, rating, genres: [genre], platformFamilies: ["pc"] });
const POOL = [g(1, "RPG"), g(2, "Ação"), g(3, "Indie"), g(4, "Corrida"), g(5, "Puzzle"), g(6, "Luta"), g(7, "Plataforma"), g(8, "Tiro")];
const pool = async () => POOL;
// Meio-dia em Brasília.
const at = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d, 15);
const q = <T,>(sql: string, p: unknown[] = []) => db.query<T>(sql, p).then((r) => r.rows);

beforeEach(async () => {
  db = await testDb();
});

describe("clube: o que a data cria", () => {
  it("1º mês: o site escolhe o jogo, sem votação; abrir de novo não cria outro", async () => {
    await ensureClub(db, at(2027, 1, 5), pool);
    await ensureClub(db, at(2027, 1, 6), pool);
    const months = await q<{ month: string; slug: string }>(`select month, slug from club_months`);
    expect(months).toHaveLength(1);
    expect(months[0].month).toBe("2027-01");
    const page = await getClubPage(db, at(2027, 1, 6));
    expect(page.game?.slug).toBe(months[0].slug);
    expect(page.voting.open).toBe(false);
    expect(page.voting.candidates).toEqual([]);
  });

  it("começando depois do dia 20: o 1º jogo fica para o mês seguinte, já com votação", async () => {
    await ensureClub(db, at(2026, 12, 24), pool);
    const page = await getClubPage(db, at(2026, 12, 24));
    expect(page.game).toBeNull();
    expect(page.topics).toEqual([]);
    expect(page.voting).toMatchObject({ open: true, month: "2027-01" });
    expect(page.voting.candidates).toHaveLength(4);
    expect(await q(`select month from club_months`)).toEqual([]);
    // Em janeiro, o mais votado começa.
    expect(await castVote(db, "u1", page.voting.candidates[2].slug, at(2026, 12, 25))).toBe("ok");
    await ensureClub(db, at(2027, 1, 1), pool);
    expect((await getClubPage(db, at(2027, 1, 1))).game?.slug).toBe(page.voting.candidates[2].slug);
  });

  it("tópico da semana: cria as semanas que já começaram, no fórum do jogo, com a etiqueta clube", async () => {
    await ensureClub(db, at(2027, 1, 9), pool);
    const page = await getClubPage(db, at(2027, 1, 9));
    expect(page.topics.map((t) => t.week)).toEqual([1, 2]);
    expect(page.nextTopicDay).toBe(15);
    const topics = await q<{ slug: string; tag: string; user_id: string | null; title: string }>(`select slug, tag, user_id, title from forum_topics order by id`);
    expect(topics.every((t) => t.slug === page.game!.slug && t.tag === "clube" && t.user_id === null)).toBe(true);
    expect(topics[0].title).toMatch(/Semana 1/);
    await ensureClub(db, at(2027, 1, 10), pool);
    expect(await q(`select id from forum_topics`)).toHaveLength(2);
  });

  it("dia 20: abre a votação com 4 candidatos sem o jogo atual", async () => {
    await ensureClub(db, at(2027, 1, 5), pool);
    await ensureClub(db, at(2027, 1, 20), pool);
    const page = await getClubPage(db, at(2027, 1, 20));
    expect(page.voting.open).toBe(true);
    expect(page.voting.month).toBe("2027-02");
    expect(page.voting.candidates).toHaveLength(4);
    expect(page.voting.candidates.map((c) => c.slug)).not.toContain(page.game!.slug);
  });

  it("o mais votado vira o jogo do mês seguinte; empate vai para a nota maior; avisa quem já entrou", async () => {
    await ensureClub(db, at(2027, 1, 5), pool);
    await joinClub(db, "u1", at(2027, 1, 5));
    await ensureClub(db, at(2027, 1, 21), pool);
    const cands = (await getClubPage(db, at(2027, 1, 21))).voting.candidates;
    expect(await castVote(db, "u1", cands[1].slug, at(2027, 1, 21))).toBe("ok");
    expect(await castVote(db, "u2", cands[1].slug, at(2027, 1, 21))).toBe("ok");
    expect(await castVote(db, "u3", cands[2].slug, at(2027, 1, 21))).toBe("ok");
    // Trocar o voto vale.
    expect(await castVote(db, "u3", cands[1].slug, at(2027, 1, 22))).toBe("ok");
    expect(await voteResults(db, "2027-02")).toEqual({ [cands[1].slug]: 3 });
    await ensureClub(db, at(2027, 2, 1), pool);
    expect((await getClubPage(db, at(2027, 2, 1))).game?.slug).toBe(cands[1].slug);
    const notices = await q<{ user_id: string; kind: string; text: string }>(`select user_id, kind, text from notifications order by id`);
    expect(notices.map((n) => n.user_id)).toEqual(["u1", "u1"]);
    expect(notices.every((n) => n.kind === "clube")).toBe(true);
    expect(notices[0].text).toMatch(/votação/i);
    expect(notices[1].text).toMatch(/fevereiro/);
  });

  it("sem votos, vence o de nota maior", async () => {
    const pool2 = async () => [g(1, "RPG", 70), g(2, "Ação", 95), g(3, "Indie", 80), g(4, "Corrida", 75), g(5, "Luta", 72)];
    await ensureClub(db, at(2027, 1, 5), pool2);
    const first = (await getClubPage(db, at(2027, 1, 5))).game!.slug;
    await ensureClub(db, at(2027, 1, 25), pool2);
    const cands = (await getClubPage(db, at(2027, 1, 25))).voting.candidates;
    const best = [...cands].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0];
    await ensureClub(db, at(2027, 2, 2), pool2);
    expect((await getClubPage(db, at(2027, 2, 2))).game!.slug).toBe(best.slug);
    expect(best.slug).not.toBe(first);
  });

  it("voto: só com a votação aberta e em candidato", async () => {
    await ensureClub(db, at(2027, 1, 5), pool);
    expect(await castVote(db, "u1", "j1", at(2027, 1, 5))).toBe("closed");
    await ensureClub(db, at(2027, 1, 20), pool);
    expect(await castVote(db, "u1", "nao-existe", at(2027, 1, 20))).toBe("invalid");
  });
});

describe("clube: participar", () => {
  it("entrar, quem zerou dentro do mês e o meu estado", async () => {
    await ensureClub(db, at(2027, 1, 5), pool);
    const slug = (await getClubPage(db, at(2027, 1, 5))).game!.slug;
    await joinClub(db, "u1", at(2027, 1, 5));
    await joinClub(db, "u1", at(2027, 1, 6));
    await joinClub(db, "u2", at(2027, 1, 6));
    const insert = (u: string, finished: number) =>
      db.query(`insert into list_items (user_id, slug, status, added_at, finished_at, game) values ($1, $2, 'zerei', 1, $3, '{}')`, [u, slug, finished]);
    await insert("u1", at(2027, 1, 10));
    await insert("u2", at(2026, 12, 10)); // zerou antes do mês: não conta
    const page = await getClubPage(db, at(2027, 1, 12));
    expect(page.members).toBe(2);
    expect(page.finished).toBe(1);
    expect(await getMyClub(db, "u1", at(2027, 1, 12))).toEqual({ member: true, vote: null });
    expect(await getMyClub(db, "u3", at(2027, 1, 12))).toEqual({ member: false, vote: null });
  });

  it("histórico: meses anteriores com participantes e zerados", async () => {
    await ensureClub(db, at(2027, 1, 5), pool);
    await joinClub(db, "u1", at(2027, 1, 5));
    await ensureClub(db, at(2027, 2, 5), pool);
    const page = await getClubPage(db, at(2027, 2, 5));
    expect(page.history.map((h) => h.month)).toEqual(["2027-01"]);
    expect(page.history[0].members).toBe(1);
    const all = await clubHistory(db);
    expect(all.map((h) => h.month)).toEqual(["2027-02", "2027-01"]);
  });

  it("admin troca um candidato", async () => {
    await ensureClub(db, at(2027, 1, 20), pool);
    const cands = (await getClubPage(db, at(2027, 1, 20))).voting.candidates;
    const other = POOL.find((p) => !cands.some((c) => c.slug === p.slug) && p.slug !== (cands[0].slug))!;
    expect(await replaceCandidate(db, "2027-02", cands[0].slug, other)).toBe(true);
    const after = (await getClubPage(db, at(2027, 1, 20))).voting.candidates.map((c) => c.slug);
    expect(after).toContain(other.slug);
    expect(after).not.toContain(cands[0].slug);
    expect(await replaceCandidate(db, "2027-02", "nao-existe", other)).toBe(false);
  });
});
