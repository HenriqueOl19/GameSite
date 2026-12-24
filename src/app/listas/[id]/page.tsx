import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ListActions } from "@/components/listas/ListActions";
import { ListView } from "@/components/listas/ListView";
import { PrivateList } from "@/components/listas/PrivateList";
import { jsonLdScript } from "@/lib/catalog/jsonld";
import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";
import { getList, type ListDetail } from "@/lib/listas/dados";
import { listIdOf, listPath } from "@/lib/listas/slug";
import { SITE_URL } from "@/lib/site";

// Pronta no servidor (o Google lê); editar, curtir e denunciar refazem a página.
export const revalidate = 3600;

export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ id: string }> };

/** A lista como qualquer pessoa vê (pública e visível), ou null. */
async function publicList(segment: string): Promise<ListDetail | null> {
  const id = listIdOf(segment);
  const db = getPool();
  if (!id || !db) return null;
  return getList(db as unknown as Db, id, null);
}

function describe(list: ListDetail): string {
  if (list.description) return list.description.slice(0, 200);
  const names = list.items.slice(0, 5).map((i) => i.game.name).join(", ");
  return `${list.gameCount} jogos escolhidos por ${list.author}: ${names}${list.gameCount > 5 ? " e mais" : ""}.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const list = await publicList((await params).id).catch(() => null);
  if (!list) return { title: "Lista — SavePoint", robots: { index: false } };
  const title = `${list.title} — lista de ${list.author} — SavePoint`;
  const description = describe(list);
  return {
    title,
    description,
    alternates: { canonical: listPath(list.id, list.title) },
    openGraph: { title, description, type: "article", locale: "pt_BR", siteName: "SavePoint" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ListPage({ params }: Props) {
  const segment = (await params).id;
  const id = listIdOf(segment);
  if (!id) notFound();
  const list = await publicList(segment);
  // Só eu ou escondida: o dono vê no navegador.
  if (!list) return <PrivateList id={id} />;
  if (segment !== `${list.id}-${list.slug}`) permanentRedirect(listPath(list.id, list.title));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: list.title,
    description: describe(list),
    numberOfItems: list.gameCount,
    itemListOrder: list.numbered ? "https://schema.org/ItemListOrderAscending" : "https://schema.org/ItemListUnordered",
    itemListElement: list.items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.game.name, url: `${SITE_URL}/jogo/${it.game.slug}` })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />
      <ListView list={list} actions={<ListActions id={list.id} title={list.title} likes={list.likes} games={list.items.map((i) => i.game)} />} />
    </>
  );
}
