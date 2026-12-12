import {
  HISTORY_RANGES,
  formatUsd,
  type HistoryRange,
  type PortfolioValuation,
} from '@stakeflow/shared';
import { TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { UNAVAILABLE } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { PerformanceChart } from '../history/performance-chart';

/**
 * Total from the M5.4 valuation. It never adds anything itself. With stale prices the total is the
 * provisional one and it is labeled.
 */
export function OverviewPanel({ valuation }: { valuation: PortfolioValuation }) {
  const [range, setRange] = useState<HistoryRange>('1D');
  const { counts, completeness, freshness, walletAddress, chainId } = valuation;
  const hasStale = freshness === 'stale' || freshness === 'partially-stale';
  const total = hasStale ? valuation.provisionalTotalUsd : valuation.totalValuedUsd;
  const unvalued = counts.unpriced + counts.error;
  // With no priced asset the total is unknown. It is not zero.
  const noPrices = counts.priced === 0 && counts.assets > 0;
  const ethValued = valuation.assets.some(
    (asset) => asset.isNative && (asset.status === 'valued' || asset.status === 'stale'),
  );

  return (
    <section
      aria-labelledby="overview-heading"
      className="bg-card flex flex-col gap-4 rounded-xl border p-4 lg:gap-5 lg:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <h2 id="overview-heading" className="text-muted-foreground text-sm font-semibold">
            Total portfolio value
          </h2>
          <p
            className="text-[2rem] leading-10 font-bold tracking-tight tabular-nums"
            title={noPrices ? undefined : `$${total}`}
          >
            {noPrices ? UNAVAILABLE : formatUsd(total)}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {completeness === 'complete' ? (
              <Badge variant="success">Complete valuation</Badge>
            ) : (
              <Badge variant="warning">
                <TriangleAlert aria-hidden />
                {completeness === 'none' ? 'Valuation unavailable' : 'Partial valuation'}
              </Badge>
            )}
            {hasStale ? (
              <Badge variant="warning">
                {freshness === 'stale' ? 'Stale prices' : 'Includes stale prices'}
              </Badge>
            ) : null}
            <span className="text-muted-foreground text-xs">
              {counts.assets} supported · {counts.priced} priced
              {unvalued > 0 ? ` · ${unvalued} unpriced` : ''}
            </span>
          </div>
        </div>

        <div
          role="group"
          aria-label="Time range"
          className="bg-secondary flex rounded-md border p-px max-lg:w-full"
        >
          {HISTORY_RANGES.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={item === range}
              onClick={() => setRange(item)}
              className={cn(
                'h-10 flex-1 rounded-[5px] text-xs font-medium lg:h-8 lg:w-12 lg:flex-none',
                item === range
                  ? 'bg-selected text-selected-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {noPrices ? (
        <p className="text-muted-foreground text-sm">
          No asset has a market price right now, so no USD value can be shown. Balances are listed
          below.
        </p>
      ) : completeness !== 'complete' ? (
        <p className="text-muted-foreground text-sm">
          The total includes assets with a market price only. Assets without a price are not counted
          as zero.
        </p>
      ) : null}
      {hasStale ? (
        <p className="text-warning text-sm">
          Some prices are older than 15 minutes. The total may differ from the current market.
        </p>
      ) : null}

      {/* Another wallet or chain remounts the chart, so nothing carries over. */}
      <PerformanceChart
        key={`${chainId}:${walletAddress}`}
        wallet={walletAddress}
        chainId={chainId}
        range={range}
      />

      <p className="text-muted-foreground text-xs">
        Sepolia assets are for testing and have no real monetary value.
        {ethValued ? ' ETH is valued at the ETH market reference price.' : ''}
      </p>
    </section>
  );
}
