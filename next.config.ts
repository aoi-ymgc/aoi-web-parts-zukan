import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Emit blocking <head> metadata (<title>, description, OGP, canonical) on all SSR routes
  // because generateMetadata() reads purely in-memory catalog data with sub-millisecond cost.
  htmlLimitedBots: /.*/,
};

export default nextConfig;
