import { GridSkeleton, TitleSkeleton } from "@/components/Skeletons";

export default function Loading() {
  return (
    <div role="status" aria-label="Carregando" className="pt-8">
      <TitleSkeleton />
      <GridSkeleton announce={false} />
    </div>
  );
}
