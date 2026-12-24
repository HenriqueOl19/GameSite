import type { MetadataRoute } from "next";

/** Permite instalar o site como app no celular (sem modo offline). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SavePoint",
    short_name: "SavePoint",
    description: "Jogos em alta, notas e onde comprar.",
    start_url: "/",
    display: "standalone",
    lang: "pt-BR",
    background_color: "#09090b",
    theme_color: "#09090b",
    icons: [
      { src: "/app-icon/192", sizes: "192x192", type: "image/png" },
      { src: "/app-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
