import { LineChart, TriangleAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { UNAVAILABLE } from '@/lib/constants';
import { formatUsd } from '../decimal';
import type { PortfolioValuation } from '../valuation-types';

const RANGES = ['1D', '1W', '1M', '1Y', 'ALL'] as const;

/**
 * Total from the M5.4 valuation. It never adds anything itself. With stale prices the total is the
 * provisional one and it is labeled.
 */
export function OverviewPanel({ valuation }: { valuation: PortfolioValuation }) {
  const { counts, completeness, freshness } = valuation;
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
      className="bg-card flex flex-col gap-5 rounded-xl border p-6"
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
          aria-label="Time range. Available when portfolio history exists."
          className="bg-secondary flex rounded-md border p-px"
        >
          {RANGES.map((range) => (
            <button
              key={range}
              type="button"
              disabled
              className="text-disabled-foreground h-8 w-12 text-xs font-medium"
            >
              {range}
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

      {/* Keeps the chart area from the design for portfolio history (M5.6). */}
      <div className="flex min-h-36 flex-1 flex-col items-center justify-center gap-2 rounded-md border border-dashed p-4 text-center">
        <LineChart className="text-muted-foreground size-6" aria-hidden />
        <p className="text-sm font-semibold">Performance history is not available yet</p>
        <p className="text-muted-foreground max-w-sm text-xs">
          StakeFlow does not record past portfolio values. The chart appears when real history is
          available.
        </p>
      </div>

      <p className="text-muted-foreground text-xs">
        Sepolia assets are for testing and have no real monetary value.
        {ethValued ? ' ETH is valued at the ETH market reference price.' : ''}
      </p>
    </section>
  );
}
