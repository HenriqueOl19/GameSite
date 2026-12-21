import { GridSkeleton, TitleSkeleton } from "@/components/Skeletons";

export default function Loading() {
  return (
    <div className="pt-8">
      <TitleSkeleton />
      <GridSkeleton />
    </div>
  );
}
