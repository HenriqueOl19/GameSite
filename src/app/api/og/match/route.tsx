import { ImageResponse } from "next/og";
import { parseShared } from "@/lib/match/compartilhar";
import { ARCHETYPES } from "@/lib/match/motor";

const BAR_COLORS = ["#a78bfa", "#22d3ee", "#34d399"];

/** Cartão do perfil de jogador do Match, para a prévia do link compartilhado. */
export async function GET(request: Request) {
  const profile = parseShared(new URL(request.url).searchParams) ?? { archetype: ARCHETYPES.ecletico, top: [] };
  const { archetype, top } = profile;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          gap: 64,
          padding: "0 90px",
          background: "radial-gradient(900px 520px at 0% 0%, #4c1d95, transparent), radial-gradient(700px 500px at 100% 100%, #155e75, transparent), #09090b",
          color: "white",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 300, height: 300, borderRadius: 150, background: "rgba(255,255,255,0.08)", border: "4px solid rgba(255,255,255,0.18)", fontSize: 170 }}>
          {archetype.emoji}
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 30, color: "#67e8f9" }}>Meu perfil de jogador</div>
          <div style={{ display: "flex", fontSize: 76, fontWeight: 800, lineHeight: 1.05, marginTop: 8 }}>{archetype.name}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 34 }}>
            {top.map((t, i) => (
              <div key={t.genre} style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 28 }}>
                <div style={{ display: "flex", width: 250, color: "#e4e4e7" }}>{t.genre}</div>
                <div style={{ display: "flex", width: 300, height: 18, borderRadius: 9, background: "rgba(255,255,255,0.1)" }}>
                  <div style={{ display: "flex", width: `${Math.max(4, t.percent)}%`, height: 18, borderRadius: 9, background: BAR_COLORS[i] }} />
                </div>
                <div style={{ display: "flex", color: "#a1a1aa" }}>{t.percent}%</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "#a1a1aa", marginTop: 40 }}>Descubra o seu no Match de jogos do SavePoint</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, s-maxage=604800, stale-while-revalidate=604800" } },
  );
}
