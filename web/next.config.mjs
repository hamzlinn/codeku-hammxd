import path from "node:path";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // module scraper ada di luar folder web/ (repo root) — izinkan di-bundle
  // dan pakai root repo sebagai dasar output tracing (harus absolut)
  outputFileTracingRoot: path.join(import.meta.dirname, ".."),
  experimental: {
    externalDir: true,
  },
};

export default nextConfig;
