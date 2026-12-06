import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@cv-forge/core"],
  serverExternalPackages: ["playwright-core"],
};
export default config;
