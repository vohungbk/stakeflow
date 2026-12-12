import { formatUsd, type PortfolioValuation } from '@stakeflow/shared';
import { PieChart as PieChartIcon } from 'lucide-react';
import { Pie, PieChart, Tooltip, type TooltipContentProps } from 'recharts';
import { EmptyState } from '@/components/states/empty-state';
import { allocate, formatShare, type AllocationSlice } from './allocation';

/** One color per slice, shared by the donut and the legend. */
const COLORS = [
  { fill: 'var(--primary)', dot: 'bg-primary' },
  { fill: 'var(--info)', dot: 'bg-info' },
  { fill: 'var(--success)', dot: 'bg-success' },
  { fill: 'var(--warning)', dot: 'bg-warning' },
] as const;

const SIZE = 124;
const RING = 22;

/** Stays within the donut, so it never leaves the card: one short line for each value. */
function SliceTooltip({ active, payload }: TooltipContentProps) {
  const slice = (payload?.[0]?.payload as { slice: AllocationSlice } | undefined)?.slice;
  if (!active || !slice) return null;

  return (
    <p className="bg-popover text-popover-foreground flex flex-col rounded-md border px-2 py-1 text-xs whitespace-nowrap tabular-nums">
      <span>{slice.symbol}</span>
      <span className="text-muted-foreground">{formatShare(slice.basisPoints)}</span>
      <span className="font-semibold">{formatUsd(slice.valueUsd)}</span>
    </p>
  );
}

export function AllocationPanel({ valuation }: { valuation: PortfolioValuation }) {
  const { slices, excludedCount } = allocate(valuation);

  const items = slices.map((slice, index) => ({
    slice,
    color: COLORS[index % COLORS.length]!,
  }));
  // The share in basis points is only the size of the arc. Shown values come from the slice.
  const arcs = items.map(({ slice, color }) => ({
    slice,
    value: slice.basisPoints,
    fill: color.fill,
  }));

  return (
    <section
      aria-labelledby="allocation-heading"
      className="bg-card flex flex-col gap-4 rounded-xl border p-4 lg:p-6"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="allocation-heading" className="text-lg font-semibold">
          Asset allocation
        </h2>
        <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          By USD value
        </p>
      </div>

      {slices.length === 0 ? (
        <EmptyState
          icon={PieChartIcon}
          title="No valued assets"
          description="Allocation appears when the wallet holds an asset that has a market price."
        />
      ) : (
        <>
          <div className="flex justify-center">
            <div
              role="img"
              aria-label={`Allocation of ${slices.length} priced ${slices.length === 1 ? 'asset' : 'assets'}`}
              className="relative size-31"
            >
              <PieChart width={SIZE} height={SIZE} accessibilityLayer={false}>
                <Pie
                  data={arcs}
                  dataKey="value"
                  innerRadius={SIZE / 2 - RING}
                  outerRadius={SIZE / 2}
                  // Clockwise from the top.
                  startAngle={90}
                  endAngle={-270}
                  stroke="none"
                  rootTabIndex={-1}
                  isAnimationActive={false}
                />
                {/* Above the center label, which is a later element. */}
                <Tooltip
                  content={SliceTooltip}
                  isAnimationActive={false}
                  wrapperStyle={{ zIndex: 10 }}
                />
              </PieChart>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-semibold">{slices.length}</span>
                <span className="text-muted-foreground text-xs">Priced</span>
              </div>
            </div>
          </div>

          <ul className="flex flex-col gap-2">
            {items.map(({ slice, color }) => (
              // In a narrow column the numbers move under the name, so the name is never hidden.
              <li
                key={slice.assetId}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm"
              >
                <span aria-hidden className={`size-2 shrink-0 rounded-full ${color.dot}`} />
                <span className="min-w-24 flex-1 break-words">
                  {slice.name}
                  {slice.isStale ? <span className="text-warning"> (stale)</span> : null}
                </span>
                <span className="ml-auto flex flex-wrap justify-end gap-x-3">
                  <span className="text-muted-foreground tabular-nums">
                    {formatShare(slice.basisPoints)}
                  </span>
                  <span className="min-w-20 text-right font-semibold tabular-nums">
                    {formatUsd(slice.valueUsd)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {excludedCount > 0 ? (
        <p className="text-muted-foreground text-xs">
          Shows the priced part only.{' '}
          {excludedCount === 1
            ? '1 asset with a balance has no market price and is not included.'
            : `${excludedCount} assets with a balance have no market price and are not included.`}
        </p>
      ) : null}
    </section>
  );
}
