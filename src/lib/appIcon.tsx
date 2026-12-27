/** Desenho do ícone do app (o cristal de save do logo sobre o céu noturno), usado por icon, apple-icon e os PNGs do manifest. */
export function AppIconArt({ size, rounded = true }: { size: number; rounded?: boolean }) {
  const pad = Math.round(size * 0.19);
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#141b3d",
        borderRadius: rounded ? Math.round(size * 0.22) : 0,
      }}
    >
      <svg width={size - pad * 2} height={size - pad * 2} viewBox="0 0 32 32">
        <path fill="#ffb347" d="M16 0 29 16 16 32 3 16Z" />
        <path fill="#ff8c42" d="M16 0v32L3 16Z" />
        <path fill="#ffd08a" d="M16 0 22.5 16 16 32 9.5 16Z" />
      </svg>
    </div>
  );
}
