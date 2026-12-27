import { ImageResponse } from "next/og";
import { getJogo } from "@/lib/catalog/catalog";
import { parseCompareSlugs } from "@/lib/catalog/comparar";
import { resizeIgdbUrl } from "@/lib/catalog/images";

/** Prévia da comparação: as capas lado a lado e "A × B × C". */
export async function GET(request: Request) {
  const slugs = parseCompareSlugs(new URL(request.url).searchParams.get("jogos") ?? undefined);
  const results = await Promise.allSettled(slugs.map((s) => getJogo(s)));
  const games = results.flatMap((r) => (r.status === "fulfilled" && r.value ? [r.value] : []));
  const title = games.length ? games.map((g) => g.name).join(" × ") : "Comparar jogos";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 36,
          background: "radial-gradient(700px 500px at 0% 0%, rgba(255,179,71,0.25), transparent), #141b3d",
          color: "white",
        }}
      >
        <div style={{ display: "flex", gap: 40 }}>
          {games.map((g) =>
            g.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={g.id} src={resizeIgdbUrl(g.coverUrl, "cover_big")} width={240} height={320} style={{ borderRadius: 18, objectFit: "cover" }} alt="" />
            ) : (
              <div key={g.id} style={{ width: 240, height: 320, borderRadius: 18, background: "#27272a", display: "flex" }} />
            ),
          )}
        </div>
        <div style={{ display: "flex", maxWidth: 1080, fontSize: 52, fontWeight: 800, textAlign: "center" }}>{title}</div>
        <div style={{ display: "flex", fontSize: 28, color: "#ffb347" }}>Comparação no SavePoint</div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } },
  );
}
