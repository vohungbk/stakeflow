'use client';

import { Card, CardContent } from '@/components/ui/card';
import { amountRead, rateRead, tokenTitle } from '@/features/contracts/format-read';
import { PoolStatusBadge } from '@/features/contracts/pool-status-badge';
import { readText } from '@/features/contracts/read';
import { ReadsNotice } from '@/features/contracts/reads-notice';
import { usePool } from '@/features/contracts/use-pool';
import { POOL_NAME } from '@/lib/constants';

function PoolGraphic() {
  return (
    <svg viewBox="0 0 186 102" className="text-primary hidden h-24 w-44 sm:block" aria-hidden>
      {[1, 0.8, 0.6, 0.4].map((scale) => (
        <path
          key={scale}
          d="M93 1 185 51 93 101 1 51Z"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.6"
          vectorEffect="non-scaling-stroke"
          transform={`translate(93 51) scale(${scale}) translate(-93 -51)`}
        />
      ))}
      <path d="M93 41 111 51 93 61 75 51Z" className="fill-focus" />
    </svg>
  );
}

export function PoolOverview() {
  const pool = usePool();
  const details = [
    { label: 'Staking token', value: readText(tokenTitle(pool.stakingToken)) },
    { label: 'Staking token address', value: readText(pool.stakingTokenAddress) },
    { label: 'Reward token', value: readText(tokenTitle(pool.rewardToken)) },
    {
      label: 'Available rewards',
      value: readText(amountRead(pool.availableRewards, pool.rewardToken)),
    },
    {
      label: 'Reward rate (whole pool)',
      value: readText(rateRead(pool.rewardRate, pool.rewardToken)),
    },
  ];

  return (
    <section aria-labelledby="pool-heading">
      <Card>
        <CardContent className="flex flex-col gap-6 lg:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-2">
              <p className="text-selected-foreground text-xs font-medium tracking-wide uppercase">
                Pool overview
              </p>
              <h2 id="pool-heading" className="text-2xl font-semibold">
                {POOL_NAME}
              </h2>
              <div className="flex flex-wrap items-center gap-3">
                <PoolStatusBadge paused={pool.paused} />
                <span className="text-muted-foreground text-sm">ERC-20 staking</span>
              </div>
            </div>
            <PoolGraphic />
            <div className="flex flex-col gap-1 md:items-end">
              <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                Total staked in pool
              </p>
              <p className="text-3xl font-bold tabular-nums lg:text-4xl">
                {readText(amountRead(pool.totalStaked, pool.stakingToken))}
              </p>
              <p className="text-muted-foreground text-sm">Across all pool participants</p>
            </div>
          </div>
          <dl className="grid gap-4 border-t pt-4 sm:grid-cols-3">
            {details.map((detail) => (
              <div key={detail.label} className="flex flex-col gap-1">
                <dt className="text-muted-foreground text-xs">{detail.label}</dt>
                <dd className="text-sm font-semibold break-all">{detail.value}</dd>
              </div>
            ))}
          </dl>
          <ReadsNotice failed={pool.failed} isFetching={pool.isFetching} />
        </CardContent>
      </Card>
    </section>
  );
}
