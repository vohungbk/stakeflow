import type { TransactionStatus, TransactionType } from '@stakeflow/shared';
import { Check, Clock, X, type LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { STATUS_LABELS, TYPES } from './presentation';

export function TypeLabel({ type }: { type: TransactionType }) {
  const { label, icon: Icon, tone } = TYPES[type];

  return (
    <span className="flex items-center gap-2 font-semibold">
      <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-md', tone)}>
        <Icon className="size-4" aria-hidden />
      </span>
      {label}
    </span>
  );
}

const STATUS_STYLES: Record<TransactionStatus, { icon: LucideIcon; tone: string }> = {
  confirmed: { icon: Check, tone: 'bg-success-surface text-success' },
  finalized: { icon: Check, tone: 'bg-success-surface text-success' },
  pending: { icon: Clock, tone: 'bg-info-surface text-info' },
  failed: { icon: X, tone: 'bg-destructive-surface text-destructive' },
};

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: TransactionStatus;
  label?: string;
  className?: string;
}) {
  const { icon: Icon, tone } = STATUS_STYLES[status];

  return (
    <Badge variant="neutral" className={cn(tone, className)}>
      <Icon aria-hidden />
      {label ?? STATUS_LABELS[status]}
    </Badge>
  );
}

/** The mobile badges: a tinted pill of 32px. */
const PILL = 'h-8 gap-2 px-2 [&>svg]:size-4';

export function TypeBadge({ type }: { type: TransactionType }) {
  const { label, short, icon: Icon, tone } = TYPES[type];

  return (
    <Badge variant="neutral" className={cn(tone, PILL)}>
      <Icon aria-hidden />
      {short ?? label}
    </Badge>
  );
}

/** The mobile design calls a mined transaction a success. */
export function MobileStatusBadge({ status }: { status: TransactionStatus }) {
  const mined = status === 'confirmed' || status === 'finalized';
  return <StatusBadge status={status} label={mined ? 'Success' : undefined} className={PILL} />;
}
