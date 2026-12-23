import Link from "next/link";

/** Topo das páginas do fórum: volta para o jogo (e para a lista, dentro de um tópico). */
export function ForumHeader({ slug, gameName, inTopic = false }: { slug: string; gameName: string; inTopic?: boolean }) {
  return (
    <nav aria-label="Caminho" className="pt-8 text-sm text-zinc-400">
      <Link href={`/jogo/${slug}`} className="hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300">
        ← {gameName}
      </Link>
      {inTopic && (
        <>
          <span aria-hidden="true" className="mx-2">
            /
          </span>
          <Link href={`/jogo/${slug}/forum`} className="hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300">
            Fórum
          </Link>
        </>
      )}
    </nav>
  );
}
