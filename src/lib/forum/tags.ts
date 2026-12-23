export const FORUM_TAGS = ["dicas", "platina", "bugs", "geral"] as const;
export type ForumTag = (typeof FORUM_TAGS)[number];
export const FORUM_TAG_LABEL: Record<ForumTag, string> = { dicas: "Dicas", platina: "Platina/Conquistas", bugs: "Bugs", geral: "Geral" };
export const isForumTag = (v: unknown): v is ForumTag => typeof v === "string" && (FORUM_TAGS as readonly string[]).includes(v);
