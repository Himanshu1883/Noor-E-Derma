import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  reactStrictMode: true,
  transpilePackages: ["three", "@react-three/fiber", "@react-three/drei"],
  serverExternalPackages: ["mongoose", "mongodb", "bcryptjs"],
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
  async redirects() {
    return [
      {
        source: "/",
        has: [{ type: "host", value: "noorederma.com" }],
        destination: "https://www.noorederma.com/",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "noorederma.com" }],
        destination: "https://www.noorederma.com/:path*",
        permanent: true,
      },
    ]
  },
}

export default nextConfig
