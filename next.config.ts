import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Phone on the same Wi-Fi loads the dev server by LAN address.
  allowedDevOrigins: ["localhost", "127.0.0.1", "192.168.4.42"],
  devIndicators: false,
  // The media route reads these with a dynamic path, so the deploy must include them.
  outputFileTracingIncludes: {
    "/nike/media/[project]/[file]": ["./private/nike/**/*"],
    "/nike/prototypes/smart-line-art": ["./private/nike/smart-line-art/**/*"],
  },
};

export default nextConfig;
