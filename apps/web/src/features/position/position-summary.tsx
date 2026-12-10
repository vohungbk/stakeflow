import { StatCard } from '@/components/stat-card';

const HINT = 'Connect wallet to view';

export function PositionSummary() {
  return (
    <section aria-label="Your position" className="grid gap-4 md:grid-cols-3">
      <StatCard label="Personal staked balance" hint={HINT} />
      <StatCard label="Wallet token balance" hint={HINT} />
      <StatCard label="Pending rewards" hint={HINT} />
    </section>
  );
}
