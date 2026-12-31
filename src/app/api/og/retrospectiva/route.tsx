import { ImageResponse } from "next/og";
import { crisUri, loadFonts } from "@/lib/og/fontes";
import { parseRecapImage } from "@/lib/retrospectiva/imagem";
import { SITE_URL } from "@/lib/site";

const W = 1080;
const H = 1920;
// Story: o Instagram cobre ~220 px no topo (perfil) e ~240 px embaixo (resposta). Nada importante ali.
const TOP = 210;
const BOTTOM = 200;
const PAD = 72;
const NAVY = "#141b3d";
const INK = "#0d1230";
const PANEL = "#1a2249";
const LINE = "#253063";
const AMBER = "#ffb347";
const PINK = "#ff6f91";
const SOFT = "#9aa6d6";
const TITLE = "Minha retrospectiva";
const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
/** Com poucos jogos, as capas ficam maiores. */
const perRow = (n: number) => (n <= 4 ? 4 : 6);
const GAP = 14;
const CHART_H = 115;

const coverUrl = (id: string) => `https://images.igdb.com/igdb/image/upload/t_cover_big/${id}.jpg`;

/** Estilos longos ("Estratégia em tempo real") encolhem para caber no bloco. */
const valueSize = (v: string) => (v.length <= 8 ? 48 : v.length <= 11 ? 40 : v.length <= 16 ? 32 : 26);

function Tile({ id, value, label }: { id: string; value: string; label: string }) {
  return (
    <div data-testid={id} style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, padding: "22px 24px", background: PANEL, border: `4px solid ${LINE}` }}>
      <div style={{ display: "flex", fontSize: valueSize(value), fontWeight: 700, color: "white", lineHeight: 1.1 }}>{value}</div>
      <div style={{ display: "flex", marginTop: 8, fontSize: 28, color: SOFT }}>{label}</div>
    </div>
  );
}

/** Retrospectiva do ano para o story (1080 × 1920). Os dados vêm do link (ver lib/retrospectiva/imagem.ts). */
export async function GET(request: Request) {
  const r = parseRecapImage(new URL(request.url).searchParams);
  const year = String(r.year);
  const { fonts, pixel, body } = await loadFonts(`${TITLE}${year}`);
  const host = new URL(SITE_URL).host;
  const maxMonth = Math.max(1, ...r.months);
  const coverW = Math.floor((W - PAD * 2 - GAP * (perRow(r.covers.length) - 1)) / perRow(r.covers.length));
  const coverH = Math.round(coverW * (4 / 3));
  const tiles = [
    r.hours > 0 ? { id: "horas", value: `~${r.hours} h`, label: r.realHours ? "horas jogadas" : "horas estimadas" } : null,
    r.style ? { id: "estilo", value: r.style, label: "estilo favorito" } : null,
    r.month ? { id: "mes", value: MONTHS[r.month - 1], label: "mês mais forte" } : null,
  ].flatMap((t) => (t ? [t] : []));

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: `${TOP}px ${PAD}px ${BOTTOM}px`, background: NAVY, color: "white", fontFamily: body }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={crisUri()} width={60} height={70} alt="" />
          <div style={{ display: "flex", fontSize: 50, fontFamily: pixel, fontWeight: 600, color: SOFT }}>{TITLE}</div>
        </div>

        {/* O ano é o herói: grande, na fonte pixel, com sombra rosa de cartucho. */}
        <div style={{ display: "flex", marginTop: 6, fontSize: 280, lineHeight: 1, fontFamily: pixel, fontWeight: 600, color: AMBER, textShadow: `10px 10px 0 ${PINK}` }}>
          {year}
        </div>

        <div data-testid="zerados" style={{ display: "flex", alignItems: "baseline", gap: 24, marginTop: 40 }}>
          <div style={{ display: "flex", fontSize: 150, fontWeight: 700, lineHeight: 1 }}>{r.finished}</div>
          <div style={{ display: "flex", fontSize: 56, color: "#eae6ff" }}>{r.finished === 1 ? "jogo zerado" : "jogos zerados"}</div>
        </div>

        {tiles.length > 0 && (
          <div style={{ display: "flex", gap: GAP, marginTop: 36 }}>
            {tiles.map((t) => (
              <Tile key={t.id} {...t} />
            ))}
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", marginTop: 32, padding: "24px 28px", background: PANEL, border: `4px solid ${LINE}` }}>
          <div style={{ display: "flex", fontSize: 28, color: SOFT }}>Mês a mês</div>
          <div data-testid="meses" style={{ display: "flex", gap: 12, marginTop: 16 }}>
            {r.months.map((n, i) => (
              <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1 }}>
                <div style={{ display: "flex", height: CHART_H, alignItems: "flex-end", width: "100%" }}>
                  <div
                    style={{
                      display: "flex",
                      width: "100%",
                      height: n > 0 ? Math.max(10, Math.round((n / maxMonth) * CHART_H)) : 6,
                      background: n > 0 ? (r.month === i + 1 ? PINK : AMBER) : LINE,
                    }}
                  />
                </div>
                <div style={{ display: "flex", marginTop: 10, fontSize: 24, color: SOFT }}>{MONTHS[i][0]}</div>
              </div>
            ))}
          </div>
        </div>

        {r.covers.length > 0 && (
          <div data-testid="capas" style={{ display: "flex", flexWrap: "wrap", gap: GAP, marginTop: 36 }}>
            {r.covers.map((id) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={id} src={coverUrl(id)} width={coverW} height={coverH} style={{ objectFit: "cover", border: `4px solid ${INK}` }} alt="" />
            ))}
          </div>
        )}

        <div style={{ display: "flex", flex: 1, minHeight: 32 }} />
        <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 24, borderTop: `4px solid ${LINE}`, fontSize: 32, color: SOFT }}>
          <div style={{ display: "flex" }}>Monte a sua no SavePoint</div>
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
