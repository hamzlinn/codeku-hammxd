/** @type {import('next').NextConfig} */
const nextConfig = {
  // module scraper ada di luar folder web/ (repo root) — izinkan di-bundle
  outputFileTracingRoot: "..",
  experimental: {
    externalDir: true,
  },
};

export default nextConfig;
