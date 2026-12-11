'use client';

import { SectionCard } from '@/components/section-card';
import { amountRead } from '@/features/contracts/format-read';
import { readText } from '@/features/contracts/read';
import { ReadsNotice } from '@/features/contracts/reads-notice';
import { useAllowance } from '@/features/contracts/use-allowance';
import { usePool } from '@/features/contracts/use-pool';
import { useWalletPosition } from '@/features/contracts/use-wallet-position';

export function PositionList() {
  const { stakingToken, rewardToken } = usePool();
  const position = useWalletPosition();
  const { allowance, failed } = useAllowance();
  const rows = [
    { label: 'Wallet balance', value: amountRead(position.walletBalance, stakingToken) },
    { label: 'Staked amount', value: amountRead(position.stakedBalance, stakingToken) },
    { label: 'Approved allowance', value: amountRead(allowance, stakingToken) },
    { label: 'Pending rewards', value: amountRead(position.pendingRewards, rewardToken) },
  ];

  return (
    <SectionCard id="position-heading" title="Your position">
      <dl className="divide-y">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-2 py-3">
            <dt className="text-muted-foreground text-sm">{row.label}</dt>
            <dd className="text-right font-medium break-all tabular-nums">{readText(row.value)}</dd>
          </div>
        ))}
      </dl>
      {position.failed || failed ? <ReadsNotice failed isFetching={position.isFetching} /> : null}
    </SectionCard>
  );
}
