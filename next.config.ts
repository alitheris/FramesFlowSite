import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// True while Cloudflare builds the site (Workers Builds sets WORKERS_CI) or when CF_BUILD=1 is set by hand.
const onCloudflare = process.env.CF_BUILD === "1" || !!process.env.WORKERS_CI;

// One static CSP. Next.js needs inline scripts without nonces, so script-src keeps 'unsafe-inline'.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${isDev ? "'unsafe-eval' " : ""}https://www.youtube.com https://s.ytimg.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://i.ytimg.com https://*.googleusercontent.com",
  "media-src 'self' blob: https:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-src https://www.youtube-nocookie.com https://www.youtube.com https://drive.google.com https://player.vimeo.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com https://checkout.stripe.com",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  // Standalone output is what the OpenNext Cloudflare build reads. It also runs on Docker or a plain Node server.
  output: "standalone",
  poweredByHeader: false,
  // Node keeps the native libsql driver outside the bundle. Workers cannot run native code, so the Cloudflare
  // build swaps in the web driver, which talks to Turso over HTTPS, and bundles it normally.
  serverExternalPackages: onCloudflare ? [] : ["@libsql/client", "libsql"],
  ...(onCloudflare ? { turbopack: { resolveAlias: { "@libsql/client": "@libsql/client/web" } } } : {}),
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "i.ytimg.com" }],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self)" },
          ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]),
        ],
      },
    ];
  },
};

export default nextConfig;
