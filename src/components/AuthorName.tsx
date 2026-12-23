import Link from "next/link";

/** Nome curto de quem escreveu, com link para o perfil público quando houver. */
export function AuthorName({ name, handle, className = "" }: { name: string; handle: string | null | undefined; className?: string }) {
  if (!handle) return <span className={className}>{name}</span>;
  return (
    <Link href={`/u/${handle}`} className={`${className} hover:text-cyan-200 hover:underline focus-visible:outline-2 focus-visible:outline-cyan-300`}>
      {name}
    </Link>
  );
}
