'use client';

import { StatCard } from '@/components/stat-card';
import { readiness, useWallet, type Readiness } from '@/features/wallet/use-wallet';

const HINTS: Record<Readiness, string> = {
  disconnected: 'Connect wallet to view',
  'wrong-network': 'Switch to Sepolia to view',
  ready: 'Not available yet',
};

export function PositionSummary() {
  const hint = HINTS[readiness(useWallet())];

  return (
    <section aria-label="Your position" className="grid gap-4 md:grid-cols-3">
      <StatCard label="Personal staked balance" hint={hint} />
      <StatCard label="Wallet token balance" hint={hint} />
      <StatCard label="Pending rewards" hint={hint} />
    </section>
  );
}
