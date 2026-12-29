import { ImageResponse } from "next/og";
import { crisUri, loadFonts } from "@/lib/og/fontes";
import { SITE_URL } from "@/lib/site";
import { parseImageQuery, TIERS, type Tier } from "@/lib/tierlist/tiers";

const SIZE = 1080;
const PAD = 64;
const NAVY = "#141b3d";
const PANEL = "#1a2249";
const LINE = "#253063";
const AMBER = "#ffb347";
const TITLE = "Minha tier list";
const LABEL_W = 110;
const ROW_H = 150;
const GAP = 8;
/** As mesmas cores das fileiras da página. */
const TIER_COLOR: Record<Tier, string> = { S: "#ff6f91", A: AMBER, B: "#34d399", C: "#38bdf8", D: "#a1a1aa" };

const coverUrl = (id: string) => `https://images.igdb.com/igdb/image/upload/t_cover_big/${id}.jpg`;

/** Tier list para compartilhar (1080 × 1080). O link só traz ids de capa do IGDB (ver lib/tierlist/tiers.ts). */
export async function GET(request: Request) {
  const rows = parseImageQuery(new URL(request.url).searchParams);
  // Letras das fileiras na fonte do texto: na pixel, o "B" parece um "8".
  const { fonts, pixel, body } = await loadFonts(TITLE);
  const host = new URL(SITE_URL).host;
  const rowW = SIZE - PAD * 2 - LABEL_W - GAP * 2;
  const coverH = ROW_H - GAP * 2;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: PAD, background: NAVY, color: "white", fontFamily: body }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={crisUri()} width={66} height={77} alt="" />
          <div style={{ display: "flex", fontSize: 64, fontFamily: pixel, fontWeight: 600 }}>{TITLE}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 32, border: `4px solid ${LINE}`, background: PANEL }}>
          {TIERS.map((t, i) => {
            const ids = rows[t];
            // Uma linha só: com muitas capas, elas encolhem para caber.
            const coverW = ids.length > 0 ? Math.min(Math.round(coverH * 0.75), Math.floor((rowW - GAP * (ids.length - 1)) / ids.length)) : 0;
            return (
              <div key={t} data-testid={`fileira-${t}`} style={{ display: "flex", height: ROW_H, borderTop: i === 0 ? "none" : `4px solid ${LINE}` }}>
                <div style={{ display: "flex", width: LABEL_W, alignItems: "center", justifyContent: "center", background: TIER_COLOR[t], color: NAVY, fontSize: 68, fontWeight: 700 }}>
                  {t}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: GAP, padding: GAP }}>
                  {ids.map((id) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={id} src={coverUrl(id)} width={coverW} height={coverH} style={{ objectFit: "cover", border: `3px solid ${NAVY}` }} alt="" />
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: "flex", flex: 1 }} />
        <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 24, borderTop: `4px solid ${LINE}`, fontSize: 30, color: "#9aa6d6" }}>
          <div style={{ display: "flex" }}>Monte a sua no SavePoint</div>
          <div style={{ display: "flex", color: AMBER }}>{host}</div>
        </div>
      </div>
    ),
    {
      width: SIZE,
      height: SIZE,
      fonts: fonts.length > 0 ? fonts : undefined,
      headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" },
    },
  );
}
