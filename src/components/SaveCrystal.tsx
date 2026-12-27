/** O cristal de save do SavePoint (decorativo). */
export function SaveCrystal({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 26 32" aria-hidden="true" className={className}>
      <path fill="#ffb347" d="M13 0 26 16 13 32 0 16Z" />
      <path fill="#ff8c42" d="M13 0v32L0 16Z" />
      <path fill="#ffd08a" d="M13 0 19.5 16 13 32 6.5 16Z" />
    </svg>
  );
}
