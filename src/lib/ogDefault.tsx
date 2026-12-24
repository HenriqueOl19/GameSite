export const OG_SIZE = { width: 1200, height: 630 };
export const OG_BACKGROUND =
  "radial-gradient(900px 500px at 10% 0%, #4c1d95, transparent), radial-gradient(800px 500px at 100% 100%, #0e7490, transparent), #09090b";

/** Cartão da prévia geral do site (também usado quando um jogo não pode ser carregado). */
export function DefaultOgCard() {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "80px",
        background: OG_BACKGROUND,
        color: "white",
      }}
    >
      <div style={{ display: "flex", fontSize: 40, fontWeight: 700, color: "#67e8f9", letterSpacing: 2 }}>SAVEPOINT</div>
      <div style={{ display: "flex", marginTop: 24, fontSize: 76, fontWeight: 800, lineHeight: 1.05 }}>Jogos em alta, notas e onde comprar</div>
      <div style={{ display: "flex", marginTop: 28, fontSize: 32, color: "#a1a1aa" }}>Compare jogos, veja preços em reais e monte sua lista.</div>
    </div>
  );
}
