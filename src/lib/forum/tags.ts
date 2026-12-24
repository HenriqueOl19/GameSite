/** Etiquetas que quem escreve pode escolher. */
export const FORUM_TAGS = ["dicas", "platina", "bugs", "geral"] as const;
/** "clube": só os tópicos semanais do Clube do jogo do mês (criados pelo site). */
export type ForumTag = (typeof FORUM_TAGS)[number] | "clube";
export const FORUM_TAG_LABEL: Record<ForumTag, string> = { dicas: "Dicas", platina: "Platina/Conquistas", bugs: "Bugs", geral: "Geral", clube: "Clube" };
/** Etiqueta que uma pessoa pode usar ao escrever. */
export const isForumTag = (v: unknown): v is ForumTag => typeof v === "string" && (FORUM_TAGS as readonly string[]).includes(v);
/** Qualquer etiqueta, para filtrar. */
export const isAnyForumTag = (v: unknown): v is ForumTag => isForumTag(v) || v === "clube";
/** Nome mostrado como autor dos tópicos do clube. */
export const CLUB_AUTHOR = "Clube SavePoint";
