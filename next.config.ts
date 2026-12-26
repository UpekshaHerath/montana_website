import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

// A production deploy without Supabase would quietly show the sample content and lock everyone out of /admin.
// Fail the Vercel build instead, so a missing variable is noticed at once. (VERCEL_ENV is set by Vercel.)
if (process.env.VERCEL_ENV === "production") {
  const missing = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"].filter((k) => !process.env[k]);
  if (missing.length) throw new Error(`Set ${missing.join(" and ")} in Vercel > Settings > Environment Variables, then redeploy.`);
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
  const jwtRole = key.startsWith("eyJ") ? (JSON.parse(Buffer.from(key.split(".")[1] ?? "", "base64url").toString() || "{}").role as string) : "";
  if (key.startsWith("sb_secret_") || jwtRole === "service_role") {
    throw new Error("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY holds a secret key. Use the publishable key: anything NEXT_PUBLIC_ is sent to every visitor.");
  }
}
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : "";

/**
 * Content Security Policy. Static (no nonce) so the public page stays prerendered and cached;
 * Next.js inline bootstrap scripts therefore need 'unsafe-inline'. Everything else is limited to
 * this site, Supabase (teacher photos), the Google Maps embed and, on preview deployments, the Vercel toolbar.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} https://vercel.live`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabase} https://vercel.live https://vercel.com`.trim(),
  "font-src 'self' data: https://vercel.live",
  `connect-src 'self' ${supabase}${dev ? " ws: wss:" : ""} https://vercel.live wss://ws-us3.pusher.com`.trim(),
  "frame-src https://maps.google.com https://www.google.com https://vercel.live",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(dev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  experimental: {
    // Photos are shrunk in the browser and capped at 1 MB on the server; this leaves room for the rest of the form.
    serverActions: { bodySizeLimit: "2mb" },
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"] },
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Admin screens: never indexed, never stored by shared caches.
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
    ];
  },
};

export default nextConfig;
