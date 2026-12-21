import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Modelo de cache "anterior" (fetch next.revalidate + revalidate por rota), conforme o plano.
  cacheComponents: false,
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
