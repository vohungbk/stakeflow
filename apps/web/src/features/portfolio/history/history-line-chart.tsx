'use client';

import type { HistoryRange } from '@stakeflow/shared';
import {
  CartesianGrid,
  Dot,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type DotItemDotProps,
  type TooltipContentProps,
} from 'recharts';
import {
  describePoint,
  formatAxisTime,
  formatAxisUsd,
  type ChartModel,
  type ChartRow,
} from './chart-model';

/** With more points than this, dots would hide the line. Lone points keep theirs. */
const MAX_DOTS = 48;

/** Time labels as parts of the window. Inside the edges, so no label is cut. */
const TICK_POSITIONS = [0.1, 0.5, 0.9];

const AXIS_TICK = { fill: 'var(--muted-foreground)', fontSize: 12 };

function PointTooltip({ active, payload }: TooltipContentProps) {
  const source = (payload?.[0]?.payload as ChartRow | undefined)?.source;
  if (!active || !source) return null;

  return (
    <p className="bg-popover text-popover-foreground max-w-56 rounded-md border px-3 py-2 text-xs font-medium tabular-nums">
      {describePoint(source)}
    </p>
  );
}

export function HistoryLineChart({ chart, range }: { chart: ChartModel; range: HistoryRange }) {
  const { rows, from, to, pointCount } = chart;

  /** Partial valuations are hollow. */
  function renderDot({ key, cx, cy, payload }: DotItemDotProps) {
    const row = payload as ChartRow;
    if (!row.source || (pointCount > MAX_DOTS && !row.isolated)) return <g key={key} />;

    const partial = row.source.completeness !== 'complete';
    return (
      <Dot
        key={key}
        cx={cx}
        cy={cy}
        r={partial ? 3 : 4}
        fill={partial ? 'var(--surface)' : 'var(--primary)'}
        stroke={partial ? 'var(--warning)' : 'var(--primary)'}
        strokeWidth={2}
      />
    );
  }

  return (
    <div
      role="group"
      aria-label={`Portfolio value, ${range}, ${pointCount} recorded points`}
      // A stacked card gives no height to share, so the chart keeps its own below `lg`.
      className="h-40 min-h-36 flex-1 max-lg:flex-none"
    >
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 320, height: 160 }}
      >
        <LineChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="time"
            type="number"
            scale="time"
            domain={[from, to]}
            ticks={TICK_POSITIONS.map((position) => from + (to - from) * position)}
            tickFormatter={(time: number) => formatAxisTime(time, range, to - from)}
            tick={AXIS_TICK}
            stroke="var(--border)"
            minTickGap={24}
          />
          <YAxis
            width="auto"
            domain={['auto', 'auto']}
            tickFormatter={formatAxisUsd}
            tick={AXIS_TICK}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={PointTooltip} cursor={{ stroke: 'var(--border)' }} />
          <Line
            dataKey="value"
            type="linear"
            stroke="var(--primary)"
            strokeWidth={2}
            dot={renderDot}
            activeDot={{ r: 5, fill: 'var(--primary)', stroke: 'var(--foreground)' }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
