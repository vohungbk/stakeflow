// Pure module. Prepares stored snapshots for the chart library. It adds no value of its own.

import { formatUsd, type HistoryRange, type PortfolioHistoryPoint } from '@stakeflow/shared';

export type StoredPoint = PortfolioHistoryPoint & { totalValueUsd: string };

export interface ChartRow {
  /** Epoch milliseconds. */
  time: number;
  /** For drawing only. Every shown value is the stored decimal string. Null breaks the line. */
  value: number | null;
  /** Missing on a row that only breaks the line. */
  source?: StoredPoint;
  /** Has no neighbor, so only a dot can show it. */
  isolated: boolean;
}

export interface ChartModel {
  rows: ChartRow[];
  pointCount: number;
  /** A missing interval splits the line. */
  hasGaps: boolean;
  from: number;
  to: number;
}

/**
 * The time axis is the whole requested window, so missing history stays visibly empty. Where an
 * interval is missing, a row without a value stops the library from joining the two sides.
 */
export function buildChart(
  data: readonly PortfolioHistoryPoint[],
  window: { from: string; to: string; resolutionSeconds: number },
): ChartModel | undefined {
  const bucket = window.resolutionSeconds * 1000;
  const segments: StoredPoint[][] = [];
  let previousBucket: number | undefined;

  for (const point of data) {
    // A snapshot without a value breaks the line too.
    if (point.totalValueUsd === null) {
      previousBucket = undefined;
      continue;
    }
    const current = Math.floor(Date.parse(point.timestamp) / bucket);
    if (previousBucket === undefined || current - previousBucket > 1) segments.push([]);
    segments[segments.length - 1]!.push(point as StoredPoint);
    previousBucket = current;
  }
  if (segments.length === 0) return undefined;

  const rows = segments.flatMap((segment, index): ChartRow[] => {
    const points = segment.map((source) => ({
      time: Date.parse(source.timestamp),
      value: Number(source.totalValueUsd),
      source,
      isolated: segment.length === 1,
    }));
    const previous = segments[index - 1]?.at(-1);
    if (!previous) return points;

    const middle = (Date.parse(previous.timestamp) + points[0]!.time) / 2;
    return [{ time: middle, value: null, isolated: false }, ...points];
  });

  return {
    rows,
    pointCount: segments.reduce((sum, segment) => sum + segment.length, 0),
    hasGaps: segments.length > 1,
    from: Date.parse(window.from),
    to: Date.parse(window.to),
  };
}

const TIME_FORMATS: Record<HistoryRange, Intl.DateTimeFormatOptions> = {
  // Both ends of a day have the same clock time, so the date is needed.
  '1D': { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' },
  '1W': { weekday: 'short', day: 'numeric', hour: '2-digit' },
  '1M': { month: 'short', day: 'numeric' },
  '1Y': { month: 'short', year: 'numeric' },
  ALL: { month: 'short', day: 'numeric', year: 'numeric' },
};

/** Axis label in the time zone of the browser. */
export function formatAxisTime(time: number, range: HistoryRange, spanMs: number): string {
  // A short total history needs the time of day, or every label reads the same.
  const format =
    range === 'ALL' && spanMs < 2 * 86_400_000 ? TIME_FORMATS['1W'] : TIME_FORMATS[range];
  return new Intl.DateTimeFormat('en-US', format).format(time);
}

export function formatPointTime(time: number): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(time);
}

const AXIS_USD = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
});
const AXIS_USD_COMPACT = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 2,
});

/** Value axis label. Large values are shortened, so the axis stays narrow. */
export function formatAxisUsd(value: number): string {
  return (Math.abs(value) >= 100_000 ? AXIS_USD_COMPACT : AXIS_USD).format(value);
}

export function describePoint(point: StoredPoint): string {
  const notes = [
    point.completeness === 'partial' ? 'partial valuation' : '',
    point.freshness && point.freshness !== 'fresh' ? 'stale prices' : '',
  ].filter(Boolean);
  const note = notes.length > 0 ? ` (${notes.join(', ')})` : '';
  return `${formatUsd(point.totalValueUsd)} on ${formatPointTime(Date.parse(point.timestamp))}${note}`;
}
