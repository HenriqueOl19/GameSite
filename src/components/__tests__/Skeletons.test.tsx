import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GridSkeleton, HeroSkeleton, RowSkeleton } from "../Skeletons";

describe("Skeletons", () => {
  it.each([
    ["HeroSkeleton", HeroSkeleton],
    ["RowSkeleton", RowSkeleton],
    ["GridSkeleton", GridSkeleton],
  ])("%s avisa que está carregando", (_, Skeleton) => {
    render(<Skeleton />);
    expect(screen.getByRole("status", { name: "Carregando" })).toBeInTheDocument();
  });

  it("GridSkeleton mostra 12 blocos", () => {
    render(<GridSkeleton />);
    expect(screen.getByRole("status").querySelectorAll("[data-skeleton-block]")).toHaveLength(12);
  });
});
