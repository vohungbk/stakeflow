'use client';

import { Layers } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { amountRead, symbolOr, tokenTitle } from '@/features/contracts/format-read';
import { PoolStatusBadge } from '@/features/contracts/pool-status-badge';
import { readText } from '@/features/contracts/read';
import { ReadsNotice } from '@/features/contracts/reads-notice';
import { usePool } from '@/features/contracts/use-pool';
import { useWalletPosition } from '@/features/contracts/use-wallet-position';
import { CHAIN_ID, NETWORK_NAME } from '@/lib/constants';

export function TokenCard() {
  const pool = usePool();
  const position = useWalletPosition();
  const symbol = symbolOr(pool.stakingToken, '');
  const details = [
    {
      label: 'Your balance',
      value: readText(amountRead(position.walletBalance, pool.stakingToken)),
    },
    { label: 'Reward token', value: readText(tokenTitle(pool.rewardToken)) },
  ];

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="bg-selected text-selected-foreground flex size-10 shrink-0 items-center lg:size-14 justify-center rounded-md">
              <Layers className="size-6" aria-hidden />
            </span>
            <div>
              <p className="text-selected-foreground text-xs font-medium tracking-wide uppercase">
                Staking token
              </p>
              <p className="text-lg font-semibold lg:text-2xl">
                {readText(pool.stakingToken.name)}
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-1 text-sm sm:items-end">
            <PoolStatusBadge paused={pool.paused} />
            <p className="font-semibold">{symbol ? `${symbol} / ERC-20` : 'ERC-20'}</p>
            <p className="text-muted-foreground">
              {NETWORK_NAME} · Chain ID {CHAIN_ID}
            </p>
          </div>
        </div>
        <dl className="grid gap-4 border-t pt-4 sm:grid-cols-2">
          {details.map((detail) => (
            <div key={detail.label} className="flex flex-col gap-1">
              <dt className="text-muted-foreground text-xs">{detail.label}</dt>
              <dd className="text-sm font-semibold wrap-anywhere">{detail.value}</dd>
            </div>
          ))}
        </dl>
        <ReadsNotice failed={pool.failed} isFetching={pool.isFetching} />
      </CardContent>
    </Card>
  );
}
