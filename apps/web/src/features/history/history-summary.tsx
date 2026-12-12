import type { TransactionListResponse } from '@stakeflow/shared';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

function Metric({
  label,
  short,
  value,
  hint,
  tone,
  dot,
}: {
  label: string;
  /** The label of the compact mobile card. */
  short: string;
  value: number | undefined;
  hint: string;
  tone: string;
  dot: string;
}) {
  return (
    <Card className="gap-1 rounded-md p-2 lg:gap-2 lg:rounded-xl lg:p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-muted-foreground text-xs font-medium uppercase lg:hidden">{short}</p>
        <p className="text-muted-foreground hidden text-sm lg:block">{label}</p>
        <span className={cn('hidden size-2 rounded-full lg:block', dot)} aria-hidden />
      </div>
      <p className="flex flex-wrap items-baseline gap-2">
        <span
          className={cn(
            'text-lg leading-6 font-semibold tabular-nums lg:text-foreground lg:text-[2rem] lg:leading-10',
            tone,
          )}
        >
          {value ?? '—'}
        </span>
        <span className={cn('hidden text-sm lg:inline', tone)}>{hint}</span>
      </p>
    </Card>
  );
}

/** Counts of all activity of the wallet. The list filters do not change them. */
export function HistorySummary({ summary }: { summary: TransactionListResponse['summary'] }) {
  const share = summary?.total
    ? `${((summary.successful / summary.total) * 100).toFixed(1)}% of total`
    : 'Confirmed on-chain';

  return (
    <div className="grid grid-cols-3 gap-2 lg:gap-4">
      <Metric
        label="Total transactions"
        short="Total"
        value={summary?.total}
        hint="All activity"
        tone="text-info"
        dot="bg-info"
      />
      <Metric
        label="Successful transactions"
        short="Success"
        value={summary?.successful}
        hint={share}
        tone="text-success"
        dot="bg-success"
      />
      <Metric
        label="Pending transactions"
        short="Pending"
        value={summary?.pending}
        hint="Awaiting confirmation"
        tone="text-info"
        dot="bg-info"
      />
    </div>
  );
}
