/** Foto da conta (do provedor de login) ou a inicial do nome. */
export function Avatar({ name, image, size = "h-8 w-8" }: { name: string; image: string | null; size?: string }) {
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element -- foto externa pequena, sem otimização
    return <img src={image} alt="" referrerPolicy="no-referrer" className={`${size} rounded-full object-cover ring-1 ring-white/20`} />;
  }
  return (
    <span aria-hidden="true" className={`bg-brand-gradient grid ${size} place-items-center rounded-full text-sm font-bold text-zinc-950`}>
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}
