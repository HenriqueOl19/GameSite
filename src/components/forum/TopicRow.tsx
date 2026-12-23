import Link from "next/link";
import type { TopicSummary } from "@/lib/browser/forum";
import { timeAgo } from "@/lib/browser/tempo";
import { FORUM_TAG_LABEL } from "@/lib/forum/tags";
import { AuthorName } from "../AuthorName";

export const DELETED_TITLE = "[tópico apagado pelo autor]";
export const badge = "rounded-full px-2 py-0.5 text-[11px] font-semibold";

/** Uma linha da lista de tópicos. */
export function TopicRow({ slug, topic }: { slug: string; topic: TopicSummary }) {
  return (
    <li className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition-colors hover:border-violet-400/40">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`${badge} bg-violet-500/20 text-violet-100`}>{FORUM_TAG_LABEL[topic.tag]}</span>
        {topic.spoiler && <span className={`${badge} bg-amber-500/15 text-amber-100`}>Spoiler</span>}
        {topic.hidden && <span className={`${badge} bg-rose-500/15 text-rose-100`}>Em revisão</span>}
        {topic.solved && <span className={`${badge} bg-emerald-500/20 text-emerald-100`}>Resolvido</span>}
      </div>
      <Link href={`/jogo/${slug}/forum/${topic.id}`} className="mt-2 block font-semibold text-white hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-300">
        {topic.deleted ? <span className="italic text-zinc-400">{DELETED_TITLE}</span> : topic.title}
      </Link>
      <p className="mt-1 flex flex-wrap gap-x-2 text-xs text-zinc-500">
        {topic.author && <AuthorName name={topic.author} handle={topic.authorHandle} />}
        <span>{topic.replies === 1 ? "1 resposta" : `${topic.replies} respostas`}</span>
        <span>{timeAgo(topic.lastActivityAt)}</span>
      </p>
    </li>
  );
}
