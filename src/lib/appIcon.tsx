/** Desenho do ícone do app (o controle do logo sobre fundo escuro), usado por icon, apple-icon e os PNGs do manifest. */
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
        background: "#09090b",
        borderRadius: rounded ? Math.round(size * 0.22) : 0,
      }}
    >
      <svg width={size - pad * 2} height={size - pad * 2} viewBox="0 0 32 32">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <path
          fill="url(#g)"
          d="M9.5 8h13a6.5 6.5 0 0 1 6.4 5.4l1.3 7.6a3.9 3.9 0 0 1-6.8 3.2L20.6 21h-9.2l-2.8 3.2a3.9 3.9 0 0 1-6.8-3.2l1.3-7.6A6.5 6.5 0 0 1 9.5 8Z"
        />
        <path fill="#09090b" d="M10 12.5h2v2h2v2h-2v2h-2v-2H8v-2h2z" />
        <circle cx="21" cy="14" r="1.4" fill="#09090b" />
        <circle cx="23.6" cy="17" r="1.4" fill="#09090b" />
      </svg>
    </div>
  );
}
