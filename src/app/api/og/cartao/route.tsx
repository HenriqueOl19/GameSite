import { ImageResponse } from "next/og";
import { PER_LEVEL } from "@/lib/browser/nivel";
import { parseCard } from "@/lib/cartao";
import { getJogoBase } from "@/lib/catalog/catalog";
import { crisUri, loadFonts } from "@/lib/og/fontes";
import { SITE_URL } from "@/lib/site";

const W = 1080;
const H = 1350;
// O cartão é um cartucho: fundo navy, corpo de plástico, adesivo âmbar e contatos dourados.
const NAVY = "#141b3d";
const INK = "#0d1230";
const SHELL = "#2b3575";
const SHELL_DARK = "#1e2658";
const AMBER = "#ffb347";
const PINK = "#ff6f91";
const GOLD = "#e3b04b";
const SOFT = "#d6dcf5";
const TITLE = "Meu save";
const BRAND = "SavePoint";

/** Nome curto o bastante para caber embaixo da capa. */
const fit = (name: string, max: number) => (name.length > max ? `${name.slice(0, max - 1).trimEnd()}…` : name);

const joinNames = (names: string[]) => (names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`);

/** Número em baixo-relevo no plástico do cartucho. */
function Stat({ id, value, label, color }: { id: string; value: number; label: string; color: string }) {
  return (
    <div
      data-testid={id}
      style={{ display: "flex", alignItems: "baseline", gap: 18, flex: 1, padding: "20px 28px", background: SHELL_DARK, border: `4px solid ${INK}`, borderRadius: 10 }}
    >
      <div style={{ display: "flex", fontSize: 88, fontWeight: 700, color, lineHeight: 1 }}>{value}</div>
      <div style={{ display: "flex", fontSize: 34, color: SOFT }}>{label}</div>
    </div>
  );
}

/** Capas em leque, como cartuchos espalhados em cima do adesivo. */
const FAN: Record<number, number[]> = { 1: [0], 2: [-4, 4], 3: [-6, 0, 6] };

/** Cartão de jogador para compartilhar (1080 × 1350, retrato do Instagram). Os dados vêm do link (ver lib/cartao.ts). */
export async function GET(request: Request) {
  const card = parseCard(new URL(request.url).searchParams);
  const [games, { fonts, pixel, body }] = await Promise.all([
    Promise.all(card.playing.map((slug) => getJogoBase(slug).catch(() => null))),
    loadFonts(`${TITLE}${BRAND}`),
  ]);
  const playing = games.flatMap((g) => (g && g.name ? [g] : []));
  const coverW = playing.length === 1 ? 300 : playing.length === 2 ? 270 : 232;
  const coverH = Math.round((coverW * 4) / 3);
  const maxName = playing.length === 1 ? 40 : playing.length === 2 ? 30 : 26;
  const angles = FAN[playing.length] ?? [];
  const progress = card.finished % PER_LEVEL;
  const toNext = PER_LEVEL - progress;
  const host = new URL(SITE_URL).host;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", padding: "56px 64px 40px", background: NAVY, color: "white", fontFamily: body }}>
        {/* Corpo do cartucho. */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "100%",
            flex: 1,
            padding: "26px 40px 0",
            background: SHELL,
            border: `6px solid ${INK}`,
            borderRadius: "36px 36px 14px 14px",
            boxShadow: `14px 14px 0 ${INK}`,
          }}
        >
          {/* Topo: marca em relevo e os sulcos para segurar. */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={crisUri()} width={60} height={70} alt="" />
              <div style={{ display: "flex", fontSize: 40, color: AMBER, fontFamily: pixel }}>{BRAND}</div>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              {Array.from({ length: 7 }, (_, i) => (
                <div key={i} style={{ display: "flex", width: 14, height: 54, background: SHELL_DARK, border: `3px solid ${INK}`, borderRadius: 4 }} />
              ))}
            </div>
          </div>

          {/* O adesivo do cartucho. */}
          <div style={{ display: "flex", flexDirection: "column", flex: 1, marginTop: 24, padding: "30px 36px 34px", background: AMBER, border: `5px solid ${INK}`, borderRadius: 16, color: NAVY }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", fontSize: 92, lineHeight: 1, fontFamily: pixel, fontWeight: 600 }}>{TITLE}</div>
              <div style={{ display: "flex", padding: "10px 22px", background: NAVY, color: AMBER, fontSize: 40, fontWeight: 700, borderRadius: 8 }}>{`Nível ${card.level}`}</div>
            </div>
            <div style={{ display: "flex", marginTop: 18, fontSize: 32, fontWeight: 700, color: "#5a3a0a" }}>Jogando agora</div>
            {playing.length > 0 ? (
              <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", gap: 26, marginTop: 10 }}>
                {playing.map((g, i) => (
                  <div key={g.slug} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: playing.length === 1 ? 640 : coverW, transform: `rotate(${angles[i] ?? 0}deg)` }}>
                    {g.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={g.coverUrl} width={coverW} height={coverH} style={{ objectFit: "cover", border: `5px solid ${INK}`, borderRadius: 8, boxShadow: `8px 8px 0 ${INK}` }} alt="" />
                    ) : (
                      <div style={{ display: "flex", width: coverW, height: coverH, background: SHELL_DARK, border: `5px solid ${INK}`, borderRadius: 8 }} />
                    )}
                    <div style={{ display: "flex", marginTop: 18, fontSize: 28, fontWeight: 700, lineHeight: 1.15, textAlign: "center", justifyContent: "center", maxHeight: 66, overflow: "hidden" }}>
                      {fit(g.name, maxName)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ display: "flex", flex: 1, flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 30 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={crisUri()} width={156} height={182} alt="" />
                <div style={{ display: "flex", fontSize: 60, fontWeight: 700, lineHeight: 1.1, textAlign: "center" }}>Escolhendo o próximo jogo</div>
              </div>
            )}
          </div>

          {/* Números em baixo-relevo. */}
          <div style={{ display: "flex", gap: 24, marginTop: 28 }}>
            <Stat id="zerados" value={card.finished} label={card.finished === 1 ? "zerado" : "zerados"} color={AMBER} />
            <Stat id="fila" value={card.queue} label="na fila" color={PINK} />
          </div>

          {/* Progresso até o próximo nível: um bloco por zerado. */}
          <div style={{ display: "flex", alignItems: "center", gap: 20, marginTop: 24 }}>
            <div data-testid="progresso" style={{ display: "flex", gap: 8 }}>
              {Array.from({ length: PER_LEVEL }, (_, i) => (
                <div
                  key={i}
                  data-cheio={i < progress ? "sim" : "nao"}
                  style={{ display: "flex", width: 54, height: 30, background: i < progress ? AMBER : SHELL_DARK, border: `4px solid ${INK}`, borderRadius: 4 }}
                />
              ))}
            </div>
            <div style={{ display: "flex", fontSize: 30, color: SOFT }}>{toNext === 1 ? `Falta 1 zerado para o nível ${card.level + 1}` : `Faltam ${toNext} zerados para o nível ${card.level + 1}`}</div>
          </div>

          {card.styles.length > 0 && <div style={{ display: "flex", marginTop: 22, fontSize: 34, color: SOFT }}>{`Curte ${joinNames(card.styles)}`}</div>}

          <div style={{ display: "flex", height: 30 }} />
          {/* Contatos dourados na borda de baixo. */}
          <div style={{ display: "flex", justifyContent: "center", gap: 12, padding: "0 30px" }}>
            {Array.from({ length: 16 }, (_, i) => (
              <div key={i} style={{ display: "flex", width: 36, height: 34, background: GOLD, borderTop: `4px solid ${INK}`, borderLeft: `3px solid ${INK}`, borderRight: `3px solid ${INK}`, borderRadius: "4px 4px 0 0" }} />
            ))}
          </div>
        </div>

        <div style={{ display: "flex", width: "100%", justifyContent: "space-between", marginTop: 34, fontSize: 30, color: "#9aa6d6" }}>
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
