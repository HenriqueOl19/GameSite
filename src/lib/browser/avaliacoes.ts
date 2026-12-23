/** Chamadas das avaliações a partir do navegador (a página do jogo continua estática). */

export type Review = {
  id: number; author: string; authorHandle: string; image: string | null; stars: number; body: string; createdAt: number;
  mine: boolean; hidden: boolean; helpful: number; votedByMe: boolean;
};
export type ReviewsMe = { canReview: boolean; reason?: "zerei"; review: Review | null };
export type ReviewsPage = { enabled: boolean; average: number | null; count: number; reviews: Review[]; next: number | null; me: ReviewsMe | null };

const OFFLINE = "Não deu para enviar agora. Tente de novo.";

/** offset: posição a partir da qual buscar (o "next" da página anterior). */
export async function fetchReviews(slug: string, offset?: number): Promise<ReviewsPage> {
  const qs = new URLSearchParams({ jogo: slug });
  if (offset) qs.set("desde", String(offset));
  const res = await fetch(`/api/avaliacoes?${qs}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`status ${res.status}`);
  return (await res.json()) as ReviewsPage;
}

export async function saveReview(input: { jogo: string; gameName: string; stars: number; body: string }): Promise<{ ok: true; review: Review } | { ok: false; message: string }> {
  try {
    const res = await fetch("/api/avaliacoes", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
    const body = (await res.json().catch(() => ({}))) as { review?: Review; message?: string };
    if (res.ok && body.review) return { ok: true, review: body.review };
    return { ok: false, message: body.message ?? (res.status === 401 ? "Entre de novo para avaliar." : OFFLINE) };
  } catch {
    return { ok: false, message: OFFLINE };
  }
}

export async function deleteMyReview(slug: string): Promise<boolean> {
  try {
    return (await fetch(`/api/avaliacoes?jogo=${encodeURIComponent(slug)}`, { method: "DELETE" })).ok;
  } catch {
    return false;
  }
}

export async function reportReview(id: number): Promise<boolean> {
  try {
    return (await fetch("/api/avaliacoes/denunciar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) })).ok;
  } catch {
    return false;
  }
}
