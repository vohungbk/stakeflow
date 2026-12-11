'use client';

import { SectionCard } from '@/components/section-card';
import { amountRead, rateRead, tokenTitle } from '@/features/contracts/format-read';
import { PoolStatusBadge } from '@/features/contracts/pool-status-badge';
import { readText } from '@/features/contracts/read';
import { ReadsNotice } from '@/features/contracts/reads-notice';
import { usePool } from '@/features/contracts/use-pool';
import { CHAIN_ID, NETWORK_NAME, POOL_NAME } from '@/lib/constants';

export function AdminPoolOverview() {
  const pool = usePool();
  const fields = [
    { label: 'Staking token', value: readText(tokenTitle(pool.stakingToken)) },
    { label: 'Reward token', value: readText(tokenTitle(pool.rewardToken)) },
    { label: 'Total staked', value: readText(amountRead(pool.totalStaked, pool.stakingToken)) },
    {
      label: 'Available rewards',
      value: readText(amountRead(pool.availableRewards, pool.rewardToken)),
    },
    { label: 'Reward rate', value: readText(rateRead(pool.rewardRate, pool.rewardToken)) },
    { label: 'Network', value: NETWORK_NAME, detail: `Testnet · Chain ID ${CHAIN_ID}` },
    { label: 'Contract owner', value: readText(pool.owner) },
  ];

  return (
    <SectionCard
      id="admin-pool-heading"
      title="Pool overview"
      description={POOL_NAME}
      aside={<PoolStatusBadge paused={pool.paused} />}
    >
      <dl className="grid gap-4 border-t pt-4 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((field) => (
          <div key={field.label} className="flex flex-col gap-1">
            <dt className="text-muted-foreground text-xs">{field.label}</dt>
            <dd className="text-lg font-semibold break-all">{field.value}</dd>
            {field.detail ? (
              <dd className="text-muted-foreground text-sm">{field.detail}</dd>
            ) : null}
          </div>
        ))}
      </dl>
      <ReadsNotice failed={pool.failed} isFetching={pool.isFetching} />
    </SectionCard>
  );
}
