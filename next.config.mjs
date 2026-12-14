import { fileURLToPath } from "node:url";

let tunnelHost;
try {
  const appUrl = new URL(process.env.APP_URL ?? "");
  if (appUrl.protocol === "https:" && appUrl.hostname !== "localhost") tunnelHost = appUrl.host;
} catch {
  // No explicit tunnel origin is configured; keep Next.js development origins restricted.
}

// Supports isolated verification builds without touching the active staging
// development server's .next output. Keep alternate outputs inside the repo.
const isolatedDistDir = process.env.YINSTATOP_DIST_DIR;
if (isolatedDistDir && !/^\.next-[a-z0-9-]+$/.test(isolatedDistDir)) {
  throw new Error("YINSTATOP_DIST_DIR must be a local .next-* directory name");
}

const nextConfig = {
  distDir: isolatedDistDir || ".next",
  turbopack: { root: fileURLToPath(new URL(".", import.meta.url)) },
  ...(tunnelHost ? {
    allowedDevOrigins: [tunnelHost],
    experimental: { serverActions: { allowedOrigins: [tunnelHost] } },
  } : {}),
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "ui-avatars.com", pathname: "/**" },
      { protocol: "https", hostname: "**.fbcdn.net", pathname: "/**" },
      { protocol: "https", hostname: "**.cdninstagram.com", pathname: "/**" },
    ],
  },
  async redirects() {
    return [
      {
        source: "/sign-in",
        destination: "/login",
        permanent: false,
      },
      {
        source: "/sign-up",
        destination: "/signup",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
