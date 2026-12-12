'use client';

import { StatCard } from '@/components/stat-card';
import { amountRead } from '@/features/contracts/format-read';
import { readText } from '@/features/contracts/read';
import { ReadsNotice } from '@/features/contracts/reads-notice';
import { usePool } from '@/features/contracts/use-pool';
import { useWalletPosition } from '@/features/contracts/use-wallet-position';
import { readiness, useWallet, type Readiness } from '@/features/wallet/use-wallet';

const HINTS: Record<Readiness, string | undefined> = {
  disconnected: 'Connect wallet to view',
  'wrong-network': 'Switch to Sepolia to view',
  ready: undefined,
};

export function PositionSummary() {
  const hint = HINTS[readiness(useWallet())];
  const { stakingToken, rewardToken } = usePool();
  const position = useWalletPosition();

  return (
    <section aria-label="Your position" className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold lg:hidden">Your balances</h2>
      <div className="grid gap-2 md:grid-cols-3 lg:gap-4">
        <StatCard
          label="Personal staked balance"
          value={readText(amountRead(position.stakedBalance, stakingToken))}
          hint={hint}
        />
        <StatCard
          label="Wallet token balance"
          value={readText(amountRead(position.walletBalance, stakingToken))}
          hint={hint}
        />
        <StatCard
          label="Pending rewards"
          value={readText(amountRead(position.pendingRewards, rewardToken))}
          hint={hint}
        />
      </div>
      {position.failed ? <ReadsNotice failed isFetching={position.isFetching} /> : null}
    </section>
  );
}
