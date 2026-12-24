import { ImageResponse } from "next/og";
import { getJogo } from "@/lib/catalog/catalog";
import { ogCardData } from "@/lib/catalog/ogCard";
import { ratingTone, type RatingTone } from "@/lib/catalog/rating";
import { DefaultOgCard, OG_BACKGROUND, OG_SIZE } from "@/lib/ogDefault";

export const alt = "Prévia do jogo no SavePoint";
export const size = OG_SIZE;
export const contentType = "image/png";

/** Cores do selo de nota: as mesmas das pílulas da página (emerald-600, amber-500, rose-600). */
const TONE: Record<RatingTone, { bg: string; fg: string }> = {
  high: { bg: "#059669", fg: "#ffffff" },
  mid: { bg: "#f59e0b", fg: "#09090b" },
  low: { bg: "#e11d48", fg: "#ffffff" },
};

/** Prévia do jogo ao compartilhar o link: capa, nome, ano e nota da crítica. */
export default async function GameOpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const card = ogCardData(await getJogo(slug).catch(() => null));
  if (!card) return new ImageResponse(<DefaultOgCard />, size);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 56, padding: "64px 72px", background: OG_BACKGROUND, color: "white" }}>
        {card.cover && (
          // eslint-disable-next-line @next/next/no-img-element -- ImageResponse só aceita <img>
          <img src={card.cover} alt="" width={330} height={440} style={{ borderRadius: 24, objectFit: "cover", boxShadow: "0 20px 60px rgba(0,0,0,.6)" }} />
        )}
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 34, fontWeight: 700, color: "#67e8f9", letterSpacing: 2 }}>SAVEPOINT</div>
          <div style={{ display: "flex", marginTop: 20, fontSize: card.title.length > 30 ? 60 : 76, fontWeight: 800, lineHeight: 1.05 }}>{card.title}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 20, marginTop: 32, fontSize: 34, color: "#d4d4d8" }}>
            {card.score !== null && (
              <div style={{ display: "flex", padding: "6px 18px", borderRadius: 14, background: TONE[ratingTone(card.score) ?? "low"].bg, color: TONE[ratingTone(card.score) ?? "low"].fg, fontWeight: 800 }}>
                {card.score}
              </div>
            )}
            {card.score !== null && <div style={{ display: "flex" }}>Nota da crítica</div>}
            {card.year !== null && <div style={{ display: "flex", color: "#a1a1aa" }}>{card.score !== null ? `· ${card.year}` : card.year}</div>}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
