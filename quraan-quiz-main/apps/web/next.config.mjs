/** @type {import('next').NextConfig} */
const useStandaloneOutput =
  process.env.NEXT_OUTPUT_STANDALONE === "true" || process.platform !== "win32";

const nextConfig = {
  ...(useStandaloneOutput ? { output: "standalone" } : {}),
  transpilePackages: ["@workspace/ui", "@workspace/i18n"],
};

export default nextConfig;
