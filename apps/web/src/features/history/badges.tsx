import type { TransactionStatus, TransactionType } from '@stakeflow/shared';
import { Check, Clock } from 'lucide-react';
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

export function StatusBadge({ status }: { status: TransactionStatus }) {
  const Icon = status === 'finalized' ? Check : Clock;

  return (
    <Badge variant={status === 'finalized' ? 'success' : 'info'}>
      <Icon aria-hidden />
      {STATUS_LABELS[status]}
    </Badge>
  );
}
