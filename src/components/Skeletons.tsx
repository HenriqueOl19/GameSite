const block = "animate-pulse rounded-xl bg-zinc-800/70 motion-reduce:animate-none";

export function HeroSkeleton() {
  return (
    <div role="status" aria-label="Carregando" className={`${block} mt-6 h-[22rem] rounded-2xl sm:h-[26rem]`} />
  );
}

export function RowSkeleton() {
  return (
    <div role="status" aria-label="Carregando" className="mt-12">
      <div className={`${block} mb-4 h-6 w-48 rounded-md`} />
      <div className="flex gap-4 overflow-hidden">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="w-36 shrink-0 sm:w-40">
            <div className={`${block} aspect-[3/4]`} />
            <div className={`${block} mt-2.5 h-3.5 w-4/5 rounded`} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function GridSkeleton() {
  return (
    <div role="status" aria-label="Carregando" className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
      {Array.from({ length: 12 }, (_, i) => (
        <div key={i} data-skeleton-block className={`${block} aspect-[3/4]`} />
      ))}
    </div>
  );
}
