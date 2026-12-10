import path from 'path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Avoid double-mounting effects in dev, which would open two live streams.
  reactStrictMode: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: path.join(__dirname),
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
