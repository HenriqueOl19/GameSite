import { after } from "next/server";
import { getJogo } from "@/lib/catalog/catalog";
import { rememberPrices } from "@/lib/precos/lembrar";
import { getAssinaturas } from "@/lib/precos/assinaturas";
import { getPrecos } from "@/lib/precos/precos";

/** Preços do jogo nas lojas brasileiras e as assinaturas em que está incluso. A CDN guarda por 6 horas. */
export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("jogo")?.trim() ?? "";
  if (!slug) return Response.json({ error: "jogo ausente" }, { status: 404 });
  try {
    const game = await getJogo(slug);
    if (!game) return Response.json({ error: "jogo não encontrado" }, { status: 404 });
    const [prices, subscriptions] = await Promise.all([getPrecos(game.storeIds), getAssinaturas(game.storeIds).catch(() => [])]);
    // Histórico: a visita passa a acompanhar o jogo e grava o preço de hoje, depois da resposta.
    if (prices.length > 0) after(() => rememberPrices({ slug: game.slug, name: game.name, storeIds: game.storeIds }, prices));
    // Tem loja mas nenhum preço veio: provavelmente as lojas falharam agora. Não guardar.
    const hasStores = Object.values(game.storeIds).some((v) => v !== null);
    if (prices.length === 0 && hasStores) return Response.json({ prices, subscriptions }, { headers: { "Cache-Control": "no-store" } });
    return Response.json(
      { prices, subscriptions },
      { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } },
    );
  } catch {
    return Response.json({ prices: [], subscriptions: [] }, { headers: { "Cache-Control": "no-store" } });
  }
}
