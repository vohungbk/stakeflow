import type { NextConfig } from 'next';

// A production build on Vercel must not fall back to the local API.
if (process.env.VERCEL_ENV === 'production' && !process.env.NEXT_PUBLIC_API_URL) {
  throw new Error('NEXT_PUBLIC_API_URL is required for a production deployment.');
}

// NEXT_PUBLIC_ values are published with the site, so the RPC URL must not hold a credential.
const rpcUrl = process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL?.trim();
if (rpcUrl && URL.canParse(rpcUrl)) {
  const { username, password, search, pathname } = new URL(rpcUrl);
  // Provider keys are a long path segment or a query parameter.
  if (username || password || search || /[A-Za-z0-9_-]{16,}/.test(pathname)) {
    // The value is not printed.
    throw new Error(
      'NEXT_PUBLIC_SEPOLIA_RPC_URL looks like it holds an API key. Use a keyless public RPC URL.',
    );
  }
}

/** No other site may frame a page that asks the wallet to sign. */
const securityHeaders = [
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
];

const nextConfig: NextConfig = {
  // Stop `next dev` and `next build` from writing AGENTS.md in this app.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  poweredByHeader: false,
  headers: async () => [{ source: '/:path*', headers: securityHeaders }],
};

export default nextConfig;
