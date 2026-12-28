import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Gallery } from "../Gallery";

const images = ["a.jpg", "b.jpg", "c.jpg"];

function dialogImage() {
  return within(screen.getByRole("dialog", { name: "Imagens de Elden Ring" })).getByRole("img");
}

describe("Gallery", () => {
  it("clicar na miniatura 2 abre a imagem 2; próxima e ← navegam", () => {
    render(<Gallery images={images} title="Elden Ring" />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir imagem 2 de 3" }));
    const dialog = screen.getByRole("dialog", { name: "Imagens de Elden Ring" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialogImage()).toHaveAttribute("src", "b.jpg");
    fireEvent.click(screen.getByRole("button", { name: "Próxima imagem" }));
    expect(dialogImage()).toHaveAttribute("src", "c.jpg");
    fireEvent.keyDown(dialog, { key: "ArrowLeft" });
    expect(dialogImage()).toHaveAttribute("src", "b.jpg");
  });

  it("Esc fecha e devolve o foco à miniatura clicada", () => {
    render(<Gallery images={images} title="Elden Ring" />);
    const thumb = screen.getByRole("button", { name: "Abrir imagem 2 de 3" });
    thumb.focus();
    fireEvent.click(thumb);
    expect(screen.getByRole("button", { name: "Fechar" })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(thumb);
  });

  it("o botão Fechar fecha e destrava a rolagem", () => {
    render(<Gallery images={images} title="Elden Ring" />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir imagem 1 de 3" }));
    expect(document.body.style.overflow).toBe("hidden");
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.body.style.overflow).toBe("");
  });

  it("com 1 imagem não há setas de navegação", () => {
    render(<Gallery images={["a.jpg"]} title="Elden Ring" />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir imagem 1 de 1" }));
    expect(screen.queryByRole("button", { name: "Imagem anterior" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Próxima imagem" })).toBeNull();
  });

  it("sem imagens não renderiza nada", () => {
    const { container } = render(<Gallery images={[]} title="Elden Ring" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("depois de clicar na imagem (foco sai do diálogo), Esc e as setas continuam funcionando", () => {
    render(<Gallery images={images} title="Elden Ring" />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir imagem 1 de 3" }));
    (document.activeElement as HTMLElement).blur();
    fireEvent.keyDown(document.body, { key: "ArrowRight" });
    expect(dialogImage()).toHaveAttribute("src", "b.jpg");
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("as miniaturas usam a imagem pequena e o diálogo a grande, as duas em WebP", () => {
    const big = "https://images.igdb.com/igdb/image/upload/t_1080p/s1.jpg";
    const { container } = render(<Gallery images={[big]} title="Elden Ring" />);
    expect(container.querySelector("ul img")).toHaveAttribute(
      "src",
      "https://images.igdb.com/igdb/image/upload/t_screenshot_med/s1.webp",
    );
    fireEvent.click(screen.getByRole("button", { name: "Abrir imagem 1 de 1" }));
    expect(dialogImage()).toHaveAttribute("src", "https://images.igdb.com/igdb/image/upload/t_1080p/s1.webp");
  });
});
