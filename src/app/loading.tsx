import { HeroSkeleton, RowSkeleton } from "@/components/Skeletons";

export default function Loading() {
  return (
    <div role="status" aria-label="Carregando">
      <HeroSkeleton announce={false} />
      <RowSkeleton announce={false} />
      <RowSkeleton announce={false} />
      <RowSkeleton announce={false} />
    </div>
  );
}
