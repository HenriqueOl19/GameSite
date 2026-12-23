import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { StarsInput, StarsView } from "../Stars";

function Harness() {
  const [v, setV] = useState(0);
  return <StarsInput value={v} onChange={setV} />;
}

describe("estrelas", () => {
  it("leitura arredonda para meia estrela", () => {
    render(<StarsView value={4.3} />);
    expect(screen.getByRole("img", { name: "4,5 de 5 estrelas" })).toBeInTheDocument();
  });

  it("setas do teclado mudam a nota", () => {
    render(<Harness />);
    const group = screen.getByRole("radiogroup", { name: "Sua nota" });
    fireEvent.keyDown(group, { key: "ArrowRight" });
    fireEvent.keyDown(group, { key: "ArrowRight" });
    expect(screen.getByRole("radio", { name: "2 estrelas" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "2 estrelas" })).toHaveFocus();
    fireEvent.keyDown(group, { key: "ArrowLeft" });
    fireEvent.keyDown(group, { key: "ArrowLeft" });
    expect(screen.getByRole("radio", { name: "1 estrela" })).toHaveAttribute("aria-checked", "true");
  });
});
