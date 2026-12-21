import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Modelo de cache "anterior" (fetch next.revalidate + revalidate por rota), conforme o plano.
  cacheComponents: false,
  images: {
    // O IGDB já entrega cada imagem no tamanho certo (t_cover_big, t_1080p...);
    // sem otimização, não gastamos a cota do otimizador de imagens da Vercel.
    unoptimized: true,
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
