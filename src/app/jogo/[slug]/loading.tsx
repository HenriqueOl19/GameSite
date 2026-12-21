import { RowSkeleton } from "@/components/Skeletons";

export default function Loading() {
  return (
    <div role="status" aria-label="Carregando">
      <div className="glass mt-6 flex flex-col gap-6 rounded-2xl p-5 sm:flex-row sm:p-8">
        <div className="aspect-[3/4] w-40 shrink-0 animate-pulse rounded-xl bg-zinc-800/70 motion-reduce:animate-none sm:w-52" />
        <div className="flex-1 space-y-3">
          <div className="h-9 w-2/3 animate-pulse rounded-md bg-zinc-800/70 motion-reduce:animate-none" />
          <div className="h-4 w-1/3 animate-pulse rounded bg-zinc-800/70 motion-reduce:animate-none" />
          <div className="h-24 w-full animate-pulse rounded bg-zinc-800/70 motion-reduce:animate-none" />
        </div>
      </div>
      <RowSkeleton announce={false} />
    </div>
  );
}
