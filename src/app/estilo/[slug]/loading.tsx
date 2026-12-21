import { GridSkeleton } from "@/components/Skeletons";

export default function Loading() {
  return (
    <div className="pt-8">
      <div className="h-9 w-56 animate-pulse rounded-md bg-zinc-800/70 motion-reduce:animate-none" />
      <GridSkeleton />
    </div>
  );
}
