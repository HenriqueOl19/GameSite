import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Page, { metadata } from "../page";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-28T12:00:00-03:00"));
});
afterEach(() => {
  vi.useRealTimers();
});

describe("/melhores", () => {
  it("anos do atual até 1980, agrupados por década", () => {
    render(<Page />);
    expect(screen.getByRole("heading", { level: 1, name: "Melhores jogos de cada ano" })).toBeInTheDocument();
    const decades = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(decades).toEqual(["Anos 2020", "Anos 2010", "Anos 2000", "Anos 1990", "Anos 1980"]);
    const s2020 = screen.getByRole("heading", { level: 2, name: "Anos 2020" }).closest("section")!;
    expect(within(s2020).getAllByRole("link").map((l) => l.textContent)).toEqual(["2026", "2025", "2024", "2023", "2022", "2021", "2020"]);
    expect(screen.getByRole("link", { name: "1980" })).toHaveAttribute("href", "/melhores/1980");
    expect(metadata.alternates?.canonical).toBe("/melhores");
  });
});
