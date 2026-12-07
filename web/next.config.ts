import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const ADMIN_HOST = "admin.nomadd.space";

const nextConfig: NextConfig = {
  // cacheComponents stays off: OpenNext on Cloudflare does not fully support it yet
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
  },
  async redirects() {
    return [
      // The site lives under /mn and /en; the bare address opens the Mongolian site
      { source: "/", missing: [{ type: "host", value: ADMIN_HOST }], destination: "/mn", permanent: false },
      // Short address for the design system page
      { source: "/styleguide", missing: [{ type: "host", value: ADMIN_HOST }], destination: "/mn/styleguide", permanent: false },
      // The admin has its own address
      { source: "/admin", has: [{ type: "host", value: "(www\\.)?nomadd\\.space" }], destination: `https://${ADMIN_HOST}/`, permanent: false },
      // …and shows nothing of the shop
      { source: "/:lang(mn|en)/:path*", has: [{ type: "host", value: ADMIN_HOST }], destination: "https://nomadd.space/:lang/:path*", permanent: false },
    ];
  },
  // admin.nomadd.space/ shows the /admin page
  async rewrites() {
    return {
      beforeFiles: [{ source: "/", has: [{ type: "host", value: ADMIN_HOST }], destination: "/admin" }],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;

// Lets `next dev` use Cloudflare bindings (env vars from .dev.vars)
initOpenNextCloudflareForDev();
