import type { NextConfig } from "next";

// Usamos el modelo de caché clásico (sin Cache Components) para mantener
// el renderizado simple: las páginas que leen la base de datos son dinámicas.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**.supabase.co" }],
  },
};

export default nextConfig;
