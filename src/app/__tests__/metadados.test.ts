import { describe, expect, it } from "vitest";
import type { Metadata } from "next";

const DEFAULT_DESCRIPTION = "Descubra os jogos em alta";

/** Páginas públicas: endereço principal próprio e descrição própria. */
const PUBLIC: [string, () => Promise<{ metadata: Metadata }>][] = [
  ["/", () => import("../page")],
  ["/em-alta", () => import("../em-alta/page")],
  ["/lancamentos", () => import("../lancamentos/page")],
  ["/lancamentos/calendario", () => import("../lancamentos/calendario/page")],
  ["/estilos", () => import("../estilos/page")],
  ["/promocoes", () => import("../promocoes/page")],
  ["/match", () => import("../match/page")],
  ["/desafio", () => import("../desafio/page")],
  ["/listas", () => import("../listas/page")],
  ["/privacidade", () => import("../privacidade/page")],
  ["/sobre", () => import("../sobre/page")],
];

describe("metadados para o Google", () => {
  it.each(PUBLIC)("%s tem canonical e descrição própria", async (path, load) => {
    const { metadata } = await load();
    expect(metadata.alternates?.canonical).toBe(path);
    if (path !== "/") {
      expect(typeof metadata.description).toBe("string");
      expect(metadata.description).not.toContain(DEFAULT_DESCRIPTION);
    }
  });

  it("cada estilo aponta para o próprio endereço, sem os filtros", async () => {
    const { generateMetadata } = await import("../estilo/[slug]/page");
    const { STYLES } = await import("@/lib/catalog/styles");
    const slug = STYLES[0].slug;
    const meta = await generateMetadata({ params: Promise.resolve({ slug }), searchParams: Promise.resolve({ nota: "80" }) });
    expect(meta.alternates?.canonical).toBe(`/estilo/${slug}`);
  });

  it("a Minha lista fica fora do Google", async () => {
    const { metadata } = await import("../minha-lista/page");
    expect(metadata.robots).toMatchObject({ index: false });
  });

  it("busca: a página vazia tem canonical; com termo ou filtro fica fora do Google, mas os links são seguidos", async () => {
    const { generateMetadata } = await import("../busca/page");
    const empty = await generateMetadata({ searchParams: Promise.resolve({}) });
    expect(empty.alternates?.canonical).toBe("/busca");
    expect(empty.robots).toBeUndefined();
    const withQuery = await generateMetadata({ searchParams: Promise.resolve({ q: "zelda" }) });
    expect(withQuery.robots).toEqual({ index: false, follow: true });
    const withFilter = await generateMetadata({ searchParams: Promise.resolve({ nota: "80" }) });
    expect(withFilter.robots).toEqual({ index: false, follow: true });
  });
});
