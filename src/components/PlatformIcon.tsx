import type { PlatformFamily } from "@/lib/catalog/types";

// Desenhos próprios e simples, que lembram cada família sem reproduzir logotipos.
const PATHS: Record<PlatformFamily, React.ReactNode> = {
  pc: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M9 20h6M12 16v4" />
    </>
  ),
  playstation: (
    <>
      <circle cx="7.5" cy="7.5" r="3" />
      <path d="M16.5 4.2l3.2 5.6h-6.4z" />
      <path d="M5 14.5l5 5M10 14.5l-5 5" />
      <rect x="14" y="14" width="5.5" height="5.5" rx="0.5" />
    </>
  ),
  xbox: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" />
    </>
  ),
  nintendo: (
    <>
      <rect x="3.5" y="3" width="7" height="18" rx="3.5" />
      <rect x="13.5" y="3" width="7" height="18" rx="3.5" />
      <circle cx="7" cy="8.5" r="1.3" />
      <circle cx="17" cy="14.5" r="1.3" />
    </>
  ),
  mobile: (
    <>
      <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
      <path d="M10.5 18.5h3" />
    </>
  ),
};

export function PlatformIcon({ family, className = "h-6 w-6" }: { family: PlatformFamily; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      data-platform-icon={family}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PATHS[family]}
    </svg>
  );
}
