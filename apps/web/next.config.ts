import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: [
    '@campus-commons/db',
    '@campus-commons/api',
    '@campus-commons/ui',
    '@campus-commons/validation',
    '@campus-commons/observability',
  ],
};

export default nextConfig;
