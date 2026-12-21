const block = "animate-pulse rounded-xl bg-zinc-800/70 motion-reduce:animate-none";

/**
 * Cada esqueleto é um aviso "Carregando" para leitores de tela. Quando vários aparecem juntos,
 * a tela de carregamento faz um aviso só e passa announce={false} para os de dentro.
 */
type Props = { announce?: boolean };

function statusProps(announce: boolean) {
  return announce ? ({ role: "status", "aria-label": "Carregando" } as const) : {};
}

export function HeroSkeleton({ announce = true }: Props) {
  return <div {...statusProps(announce)} className={`${block} mt-6 h-[22rem] rounded-2xl sm:h-[26rem]`} />;
}

export function RowSkeleton({ announce = true }: Props) {
  return (
    <div {...statusProps(announce)} className="mt-12">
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

export function GridSkeleton({ announce = true }: Props) {
  return (
    <div {...statusProps(announce)} className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
      {Array.from({ length: 12 }, (_, i) => (
        <div key={i} data-skeleton-block className={`${block} aspect-[3/4]`} />
      ))}
    </div>
  );
}

/** Bloco de título usado nas telas de carregamento de estilo e busca. */
export function TitleSkeleton() {
  return <div className={`${block} h-9 w-56 rounded-md`} />;
}
