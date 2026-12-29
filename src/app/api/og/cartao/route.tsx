import { ImageResponse } from "next/og";
import { parseCard } from "@/lib/cartao";
import { getJogoBase } from "@/lib/catalog/catalog";
import { crisUri, loadFonts } from "@/lib/og/fontes";
import { SITE_URL } from "@/lib/site";

const W = 1080;
const H = 1350;
const NAVY = "#141b3d";
const PANEL = "#1a2249";
const LINE = "#253063";
const AMBER = "#ffb347";
const PINK = "#ff5fa2";
const TITLE = "Meu save";
const BRAND = "SavePoint";

/** Nome curto o bastante para caber em duas linhas embaixo da capa. */
const fit = (name: string, max: number) => (name.length > max ? `${name.slice(0, max - 1).trimEnd()}…` : name);

const joinNames = (names: string[]) => (names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`);

function Stat({ id, value, label, color }: { id: string; value: number; label: string; color: string }) {
  return (
    <div
      data-testid={id}
      style={{ display: "flex", flexDirection: "column", flex: 1, padding: "22px 30px", background: PANEL, border: `4px solid ${LINE}`, boxShadow: `8px 8px 0 #0d1230` }}
    >
      <div style={{ display: "flex", fontSize: 84, fontWeight: 700, color, lineHeight: 1 }}>{value}</div>
      <div style={{ display: "flex", fontSize: 32, color: "#d6dcf5", marginTop: 8 }}>{label}</div>
    </div>
  );
}

/** Cartão de jogador para compartilhar (1080 × 1350, retrato do Instagram). Os dados vêm do link (ver lib/cartao.ts). */
export async function GET(request: Request) {
  const card = parseCard(new URL(request.url).searchParams);
  const [games, { fonts, pixel, body }] = await Promise.all([
    Promise.all(card.playing.map((slug) => getJogoBase(slug).catch(() => null))),
    loadFonts(`${TITLE}${BRAND}`),
  ]);
  const playing = games.flatMap((g) => (g && g.name ? [g] : []));
  const coverW = playing.length === 1 ? 270 : playing.length === 2 ? 250 : 220;
  const maxName = playing.length === 1 ? 40 : playing.length === 2 ? 30 : 26;
  const host = new URL(SITE_URL).host;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: 72, background: NAVY, color: "white", fontFamily: body }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={crisUri()} width={84} height={98} alt="" />
            <div style={{ display: "flex", fontSize: 44, color: AMBER, fontFamily: pixel }}>{BRAND}</div>
          </div>
          <div style={{ display: "flex", padding: "12px 26px", background: AMBER, color: NAVY, fontSize: 44, fontWeight: 700 }}>{`Nível ${card.level}`}</div>
        </div>

        <div style={{ display: "flex", marginTop: 44, fontSize: 104, lineHeight: 1.1, fontFamily: pixel, fontWeight: 600 }}>{TITLE}</div>
        <div style={{ display: "flex", marginTop: 26, height: 8, width: 220, background: AMBER }} />

        <div style={{ display: "flex", marginTop: 40, fontSize: 34, fontWeight: 700, color: "#9aa6d6" }}>Jogando agora</div>
        {playing.length > 0 ? (
          <div style={{ display: "flex", gap: 32, marginTop: 22 }}>
            {playing.map((g) => (
              <div key={g.slug} style={{ display: "flex", flexDirection: "column", width: coverW }}>
                {g.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={g.coverUrl} width={coverW} height={Math.round(coverW * 4 / 3)} style={{ objectFit: "cover", border: `4px solid ${NAVY}`, boxShadow: `10px 10px 0 ${AMBER}` }} alt="" />
                ) : (
                  <div style={{ display: "flex", width: coverW, height: Math.round(coverW * 4 / 3), background: PANEL, boxShadow: `10px 10px 0 ${AMBER}` }} />
                )}
                <div style={{ display: "flex", marginTop: 22, fontSize: 30, fontWeight: 700, lineHeight: 1.2, maxHeight: 72, overflow: "hidden" }}>{fit(g.name, maxName)}</div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: "flex", marginTop: 22, fontSize: 56, fontWeight: 700 }}>Escolhendo o próximo jogo</div>
        )}

        <div style={{ display: "flex", flex: 1, minHeight: 32 }} />

        <div style={{ display: "flex", gap: 32 }}>
          <Stat id="zerados" value={card.finished} label={card.finished === 1 ? "zerado" : "zerados"} color={AMBER} />
          <Stat id="fila" value={card.queue} label="na fila" color={PINK} />
        </div>
        {card.styles.length > 0 && (
          <div style={{ display: "flex", marginTop: 32, fontSize: 38, color: "#d6dcf5" }}>{`Curte ${joinNames(card.styles)}`}</div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 40, paddingTop: 28, borderTop: `4px solid ${LINE}`, fontSize: 30, color: "#9aa6d6" }}>
          <div style={{ display: "flex" }}>Monte o seu no SavePoint</div>
          <div style={{ display: "flex", color: AMBER }}>{host}</div>
        </div>
      </div>
    ),
    {
      width: W,
      height: H,
      fonts: fonts.length > 0 ? fonts : undefined,
      headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" },
    },
  );
}
