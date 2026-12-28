import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Modelo de cache "anterior" (fetch next.revalidate + revalidate por rota), conforme o plano.
  cacheComponents: false,
  images: {
    // Sem o otimizador da Vercel (tem cota): o loader pede ao próprio IGDB o tamanho certo para cada
    // tela (t_cover_small, t_cover_big, t_720p...), já em WebP.
    loader: "custom",
    loaderFile: "./src/lib/imagens/igdbLoader.ts",
    remotePatterns: [{ protocol: "https", hostname: "images.igdb.com", pathname: "/igdb/image/upload/**" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
