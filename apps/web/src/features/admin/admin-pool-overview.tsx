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
      {/* Label and value share a row on mobile, and stack in the desktop grid. */}
      <dl className="flex flex-col gap-4 border-t pt-4 lg:grid lg:grid-cols-3">
        {fields.map((field) => (
          <div
            key={field.label}
            className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 lg:flex-col lg:items-stretch lg:justify-start"
          >
            <dt className="text-muted-foreground text-sm lg:text-xs">{field.label}</dt>
            <dd className="ml-auto max-w-full text-right font-semibold wrap-anywhere lg:ml-0 lg:text-left lg:text-lg">
              {field.value}
            </dd>
            {field.detail ? (
              <dd className="text-muted-foreground w-full text-right text-xs lg:text-left lg:text-sm">
                {field.detail}
              </dd>
            ) : null}
          </div>
        ))}
      </dl>
      <ReadsNotice failed={pool.failed} isFetching={pool.isFetching} />
    </SectionCard>
  );
}
