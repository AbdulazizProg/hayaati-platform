import type { NextConfig } from "next";

// For GitHub Pages static export
// The repo name is auto-detected from GITHUB_REPOSITORY env var (format: "user/repo")
// or fallback to GITHUB_REPOSITORY_NAME, or default "hayaati-platform"
function getRepoName(): string {
  // GitHub Actions sets GITHUB_REPOSITORY = "username/repo-name"
  if (process.env.GITHUB_REPOSITORY) {
    const parts = process.env.GITHUB_REPOSITORY.split("/");
    if (parts.length >= 2) return parts[1];
  }
  if (process.env.GITHUB_REPOSITORY_NAME) return process.env.GITHUB_REPOSITORY_NAME;
  return "hayaati-platform";
}

const isProd = process.env.NODE_ENV === "production";
const repoName = getRepoName();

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
