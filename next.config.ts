import type { NextConfig } from "next";
import path from "path";
import { fileURLToPath } from "url";

const configRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // Static files only: no server to wake, served from the CDN.
  output: "export",
  // Gives out/resume/index.html, so it cannot collide with public/resume.html.
  trailingSlash: true,
  turbopack: {
    root: configRoot,
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
  productionBrowserSourceMaps: false,
};

export default nextConfig;
