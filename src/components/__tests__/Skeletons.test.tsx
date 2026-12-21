import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GridSkeleton, HeroSkeleton, RowSkeleton } from "../Skeletons";
import HomeLoading from "@/app/loading";
import JogoLoading from "@/app/jogo/[slug]/loading";
import EstiloLoading from "@/app/estilo/[slug]/loading";
import BuscaLoading from "@/app/busca/loading";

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

  it("com announce={false} não vira um aviso próprio", () => {
    render(<RowSkeleton announce={false} />);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it.each([
    ["início", HomeLoading],
    ["jogo", JogoLoading],
    ["estilo", EstiloLoading],
    ["busca", BuscaLoading],
  ])("a tela de carregamento de %s avisa uma única vez", (_, Loading) => {
    render(<Loading />);
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveAccessibleName("Carregando");
  });

  it("a busca carregando mostra a grade, não o carrossel", () => {
    render(<BuscaLoading />);
    expect(screen.getByRole("status").querySelectorAll("[data-skeleton-block]")).toHaveLength(12);
  });
});
