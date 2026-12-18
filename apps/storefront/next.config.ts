import type { NextConfig } from 'next';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: [
    '@fc/api-client',
    '@fc/db-types',
    '@fc/design-system',
    '@fc/domain',
    '@fc/i18n',
    '@fc/server',
    '@fc/storefront-ui',
    '@fc/validation',
  ],
  async redirects() {
    // Default locale pending owner decision Q3.
    return [{ source: '/', destination: '/ar', permanent: false }];
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default config;
