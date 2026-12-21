import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { VideoTabs } from "../VideoTabs";

const three = [
  { videoId: "aaa", label: "Anúncio" },
  { videoId: "bbb", label: "Gameplay" },
  { videoId: "ccc", label: "Lançamento" },
];

describe("VideoTabs", () => {
  it("abas com o 1º vídeo selecionado e só a miniatura, sem iframe", () => {
    const { container } = render(<VideoTabs videos={three} gameName="Elden Ring" />);
    const tabs = screen.getAllByRole("tab");
    expect(screen.getByRole("tablist")).toBeInTheDocument();
    expect(tabs).toHaveLength(3);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(container.querySelector('img[src="https://i.ytimg.com/vi/aaa/hqdefault.jpg"]')).not.toBeNull();
    expect(screen.getByRole("button", { name: "Assistir: Anúncio" })).toBeInTheDocument();
    expect(container.querySelector("iframe")).toBeNull();
  });

  it("clicar em Assistir carrega o vídeo do YouTube sem cookies", () => {
    const { container } = render(<VideoTabs videos={three} gameName="Elden Ring" />);
    fireEvent.click(screen.getByRole("button", { name: "Assistir: Anúncio" }));
    const iframe = container.querySelector("iframe");
    expect(iframe).toHaveAttribute("src", "https://www.youtube-nocookie.com/embed/aaa?autoplay=1");
    expect(iframe).toHaveAttribute("title", "Elden Ring: Anúncio");
  });

  it("trocar de aba volta para a miniatura do outro vídeo", () => {
    const { container } = render(<VideoTabs videos={three} gameName="Elden Ring" />);
    fireEvent.click(screen.getByRole("button", { name: "Assistir: Anúncio" }));
    fireEvent.click(screen.getAllByRole("tab")[1]);
    expect(container.querySelector("iframe")).toBeNull();
    expect(container.querySelector('img[src="https://i.ytimg.com/vi/bbb/hqdefault.jpg"]')).not.toBeNull();
    expect(screen.getByRole("button", { name: "Assistir: Gameplay" })).toBeInTheDocument();
  });

  it("setas do teclado andam entre as abas, dando a volta", () => {
    render(<VideoTabs videos={three} gameName="Elden Ring" />);
    const tabs = screen.getAllByRole("tab");
    fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
    expect(screen.getAllByRole("tab")[1]).toHaveAttribute("aria-selected", "true");
    expect(screen.getAllByRole("tab")[1]).toHaveFocus();
    fireEvent.keyDown(screen.getAllByRole("tab")[1], { key: "ArrowLeft" });
    fireEvent.keyDown(screen.getAllByRole("tab")[0], { key: "ArrowLeft" });
    expect(screen.getAllByRole("tab")[2]).toHaveAttribute("aria-selected", "true");
  });

  it("com 1 vídeo não há abas; com 0, nada", () => {
    const { rerender, container } = render(<VideoTabs videos={[three[0]]} gameName="Elden Ring" />);
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.getByRole("button", { name: "Assistir: Anúncio" })).toBeInTheDocument();
    rerender(<VideoTabs videos={[]} gameName="Elden Ring" />);
    expect(container).toBeEmptyDOMElement();
  });
});
