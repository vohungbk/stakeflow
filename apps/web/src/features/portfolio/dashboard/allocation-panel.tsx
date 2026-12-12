import { PieChart } from 'lucide-react';
import { EmptyState } from '@/components/states/empty-state';
import type { PortfolioValuation } from '../valuation-types';
import { formatUsd } from '../decimal';
import { allocate, formatShare } from './allocation';

/** One color per slice, shared by the donut and the legend. */
const COLORS = [
  { stroke: 'stroke-primary', dot: 'bg-primary' },
  { stroke: 'stroke-info', dot: 'bg-info' },
  { stroke: 'stroke-success', dot: 'bg-success' },
  { stroke: 'stroke-warning', dot: 'bg-warning' },
] as const;

const SIZE = 124;
const STROKE = 22;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function AllocationPanel({ valuation }: { valuation: PortfolioValuation }) {
  const { slices, excludedCount } = allocate(valuation);

  const arcs = slices.map((slice, index) => ({
    slice,
    color: COLORS[index % COLORS.length]!,
    length: (slice.basisPoints / 10_000) * CIRCUMFERENCE,
    offset: slices
      .slice(0, index)
      .reduce((sum, previous) => sum + (previous.basisPoints / 10_000) * CIRCUMFERENCE, 0),
  }));

  return (
    <section
      aria-labelledby="allocation-heading"
      className="bg-card flex flex-col gap-4 rounded-xl border p-6"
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
          icon={PieChart}
          title="No valued assets"
          description="Allocation appears when the wallet holds an asset that has a market price."
        />
      ) : (
        <>
          <div className="flex justify-center">
            <div className="relative size-31">
              <svg
                width={SIZE}
                height={SIZE}
                viewBox={`0 0 ${SIZE} ${SIZE}`}
                role="img"
                aria-label={`Allocation of ${slices.length} priced ${slices.length === 1 ? 'asset' : 'assets'}`}
                className="-rotate-90"
              >
                <circle
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={RADIUS}
                  fill="none"
                  strokeWidth={STROKE}
                  className="stroke-secondary"
                />
                {arcs.map(({ slice, color, length, offset: start }) => (
                  <circle
                    key={slice.assetId}
                    cx={SIZE / 2}
                    cy={SIZE / 2}
                    r={RADIUS}
                    fill="none"
                    strokeWidth={STROKE}
                    strokeDasharray={`${length} ${CIRCUMFERENCE - length}`}
                    strokeDashoffset={-start}
                    className={color.stroke}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-semibold">{slices.length}</span>
                <span className="text-muted-foreground text-xs">Priced</span>
              </div>
            </div>
          </div>

          <ul className="flex flex-col gap-2">
            {arcs.map(({ slice, color }) => (
              <li key={slice.assetId} className="flex items-center gap-3 text-sm">
                <span aria-hidden className={`size-2 shrink-0 rounded-full ${color.dot}`} />
                <span className="min-w-0 flex-1 truncate">
                  {slice.name}
                  {slice.isStale ? <span className="text-warning"> (stale)</span> : null}
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {formatShare(slice.basisPoints)}
                </span>
                <span className="w-24 text-right font-semibold tabular-nums">
                  {formatUsd(slice.valueUsd)}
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
