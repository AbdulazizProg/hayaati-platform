import type { NextConfig } from "next";

// For GitHub Pages static export
// Replace 'hayaati-platform' with your actual GitHub repo name
const isProd = process.env.NODE_ENV === "production";
const repoName = process.env.GITHUB_REPOSITORY_NAME || "hayaati-platform";

const nextConfig: NextConfig = {
  output: "export",
  // GitHub Pages serves at https://<user>.github.io/<repo>/ so we need basePath
  basePath: isProd ? `/${repoName}` : "",
  assetPrefix: isProd ? `/${repoName}/` : undefined,
  images: {
    unoptimized: true, // required for static export
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  trailingSlash: true,
};

export default nextConfig;
