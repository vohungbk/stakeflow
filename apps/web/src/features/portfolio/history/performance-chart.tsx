'use client';

import type { HistoryRange, PortfolioHistoryResponse } from '@stakeflow/shared';
import { LineChart } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiRequestError } from '@/lib/api';
import { buildChart, formatPointTime, type ChartModel } from './chart-model';
import { HistoryLineChart } from './history-line-chart';
import { usePortfolioHistory, useTrackWallet } from './use-portfolio-history';

function Placeholder({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-36 flex-1 flex-col items-center justify-center gap-2 rounded-md border border-dashed p-4 text-center">
      <LineChart className="text-muted-foreground size-6" aria-hidden />
      <p className="text-sm font-semibold">{title}</p>
      {children}
    </div>
  );
}

function Hint({ children }: { children: ReactNode }) {
  return <p className="text-muted-foreground max-w-sm text-xs">{children}</p>;
}

function TrackPrompt({ wallet, chainId }: { wallet: string; chainId: number }) {
  const track = useTrackWallet();
  const code = track.error instanceof ApiRequestError ? track.error.code : undefined;

  return (
    <Placeholder title="No performance history yet">
      <Hint>
        Start tracking to record this wallet&apos;s value from now on. StakeFlow stores the public
        address. No signature is needed. Past values are not available.
      </Hint>
      <Button
        variant="outline"
        disabled={track.isPending}
        onClick={() => track.mutate({ wallet, chainId })}
      >
        {track.isPending ? 'Starting…' : 'Start tracking'}
      </Button>
      {track.isError ? (
        <p role="alert" className="text-destructive text-xs">
          {code === 'RATE_LIMITED'
            ? 'Too many requests. Try again in a minute.'
            : code === 'TRACKING_LIMIT_REACHED'
              ? 'No more wallets can be tracked.'
              : 'Tracking could not be started. Try again.'}
        </p>
      ) : null}
    </Placeholder>
  );
}

function Plot({
  chart,
  range,
  history,
}: {
  chart: ChartModel;
  range: HistoryRange;
  history: PortfolioHistoryResponse;
}) {
  const { pointCount, hasGaps, from } = chart;
  const { data, meta } = history;

  const partial = data.filter((point) => point.completeness !== 'complete').length;
  const unvalued = data.length - pointCount;
  const first = meta.firstSnapshotAt ? Date.parse(meta.firstSnapshotAt) : undefined;
  const limited = pointCount < 2 || (range !== 'ALL' && first !== undefined && first > from);

  return (
    <figure className="flex flex-1 flex-col gap-2">
      <HistoryLineChart chart={chart} range={range} />

      <figcaption className="text-muted-foreground flex flex-col gap-1 text-xs">
        {limited && first !== undefined ? (
          <span>
            Limited history: recording started {formatPointTime(first)}.{' '}
            {pointCount === 1 ? 'Only 1 point is recorded in this range.' : ''}
          </span>
        ) : null}
        {hasGaps ? <span>Gaps mean no value was recorded at that time.</span> : null}
        {partial > 0 ? (
          <span>
            Hollow points are partial valuations: assets without a market price are not included.
          </span>
        ) : null}
        {unvalued > 0 ? (
          <span>
            {unvalued} recorded {unvalued === 1 ? 'point has' : 'points have'} no price and{' '}
            {unvalued === 1 ? 'is' : 'are'} not drawn.
          </span>
        ) : null}
        {!meta.collectionEnabled ? <span>Recording is turned off right now.</span> : null}
      </figcaption>
    </figure>
  );
}

/** Recorded portfolio values of one wallet. Nothing is estimated or filled in. */
export function PerformanceChart({
  wallet,
  chainId,
  range,
}: {
  wallet: string;
  chainId: number;
  range: HistoryRange;
}) {
  const address = wallet.toLowerCase();
  const {
    data: history,
    isError,
    isPending,
    refetch,
  } = usePortfolioHistory({
    wallet: address,
    chainId,
    range,
  });

  if (isPending) {
    return (
      <div role="status" className="flex flex-1">
        <span className="sr-only">Loading portfolio history</span>
        <Skeleton className="min-h-36 flex-1" />
      </div>
    );
  }

  // A failed refresh keeps the history that was already loaded.
  if (!history) {
    return (
      <Placeholder title="Could not load portfolio history">
        <Hint>No values are shown. {isError ? 'Try again.' : ''}</Hint>
        <Button variant="outline" onClick={() => void refetch()}>
          Retry
        </Button>
      </Placeholder>
    );
  }

  const { meta, data } = history;
  if (meta.snapshotCount === 0) {
    if (!meta.collectionEnabled) {
      return (
        <Placeholder title="Performance history is not available yet">
          <Hint>History recording is turned off.</Hint>
        </Placeholder>
      );
    }
    return meta.trackedSince ? (
      <Placeholder title="Tracking started">
        <Hint>The first value appears here after it is recorded.</Hint>
      </Placeholder>
    ) : (
      <TrackPrompt wallet={address} chainId={chainId} />
    );
  }

  const chart = meta.from
    ? buildChart(data, { from: meta.from, to: meta.to, resolutionSeconds: meta.resolutionSeconds })
    : undefined;

  if (!chart) {
    return (
      <Placeholder title={data.length === 0 ? 'No data in this range' : 'No value to show'}>
        <Hint>
          {data.length === 0
            ? 'Nothing was recorded in this time range. Try a longer range.'
            : 'The recorded points have no market price, so no USD value can be drawn.'}
        </Hint>
      </Placeholder>
    );
  }

  return <Plot key={range} chart={chart} range={range} history={history} />;
}
