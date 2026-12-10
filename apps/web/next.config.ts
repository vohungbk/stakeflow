import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Stop `next dev` and `next build` from writing AGENTS.md in this app.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
