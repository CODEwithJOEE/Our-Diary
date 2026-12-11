import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Photos are uploaded straight from the browser to Supabase Storage, so
  // server actions only carry small JSON payloads. The previous 20mb body
  // limit only made abuse easier; the default (1mb) is plenty.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
