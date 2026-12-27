import { describe, expect, it, vi } from "vitest";

const Comecar = vi.fn((props: { voltar: string }) => <p>volta para {props.voltar}</p>);
vi.mock("@/components/comecar/Comecar", () => ({ Comecar: (p: { voltar: string }) => Comecar(p) }));

import { render, screen } from "@testing-library/react";
import Page, { metadata } from "../page";

describe("página /comecar", () => {
  it("passa o endereço de volta, só se for do site", async () => {
    render(await Page({ searchParams: Promise.resolve({ voltar: "/match" }) }));
    expect(screen.getByText("volta para /match")).toBeInTheDocument();
    render(await Page({ searchParams: Promise.resolve({ voltar: "https://evil.com" }) }));
    expect(screen.getByText("volta para /")).toBeInTheDocument();
  });

  it("não aparece no Google", () => {
    expect(metadata.robots).toEqual({ index: false, follow: true });
  });
});
