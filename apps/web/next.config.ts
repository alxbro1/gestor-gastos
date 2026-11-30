import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ['@gastos/shared'],
  experimental: {
    optimizePackageImports: ['recharts'],
  },
};

export default nextConfig;
