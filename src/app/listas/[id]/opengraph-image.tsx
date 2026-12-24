import { ImageResponse } from "next/og";
import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";
import { getList } from "@/lib/listas/dados";
import { listIdOf } from "@/lib/listas/slug";
import { DefaultOgCard, OG_BACKGROUND, OG_SIZE } from "@/lib/ogDefault";

export const alt = "Prévia da lista no SavePoint";
export const size = OG_SIZE;
export const contentType = "image/png";

/** Prévia da lista ao compartilhar: mosaico de capas, título, autor e número de jogos. */
export default async function ListOpenGraphImage({ params }: { params: Promise<{ id: string }> }) {
  const id = listIdOf((await params).id);
  const db = getPool();
  const list = id && db ? await getList(db as unknown as Db, id, null).catch(() => null) : null;
  if (!list) return new ImageResponse(<DefaultOgCard />, size);
  const covers = list.covers.filter((c): c is string => Boolean(c)).slice(0, 4);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 56, padding: "64px 72px", background: OG_BACKGROUND, color: "white" }}>
        <div style={{ display: "flex", flexWrap: "wrap", width: 420, gap: 12 }}>
          {covers.map((c) => (
            // eslint-disable-next-line @next/next/no-img-element -- ImageResponse só aceita <img>
            <img key={c} src={c} alt="" width={204} height={250} style={{ borderRadius: 16, objectFit: "cover" }} />
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 18 }}>
          <div style={{ display: "flex", fontSize: 30, fontWeight: 700, color: "#67e8f9", letterSpacing: 2 }}>LISTA · SAVEPOINT</div>
          <div style={{ display: "flex", fontSize: list.title.length > 40 ? 54 : 66, fontWeight: 700, lineHeight: 1.05 }}>{list.title}</div>
          <div style={{ display: "flex", fontSize: 30, color: "#a1a1aa" }}>
            {`${list.gameCount} jogos · por ${list.author}`}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
