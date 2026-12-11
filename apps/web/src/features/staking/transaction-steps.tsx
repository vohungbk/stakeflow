import { Badge } from '@/components/ui/badge';
import { isBusy, type TransactionState } from '@/features/transactions/store';

type Step = { label: string; variant: 'neutral' | 'info' | 'success' };

function running(transaction: TransactionState | undefined, kind: 'approve' | 'stake'): boolean {
  return transaction?.kind === kind && isBusy(transaction);
}

export function TransactionSteps({
  symbol,
  hasAmount,
  approved,
  transaction,
}: {
  symbol: string;
  hasAmount: boolean;
  approved: boolean;
  transaction: TransactionState | undefined;
}) {
  const approval: Step = running(transaction, 'approve')
    ? { label: 'In progress', variant: 'info' }
    : approved
      ? { label: 'Approved', variant: 'success' }
      : { label: hasAmount ? 'Required' : 'Not started', variant: 'neutral' };
  const stake: Step = running(transaction, 'stake')
    ? { label: 'In progress', variant: 'info' }
    : { label: approved ? 'Ready' : 'Not started', variant: 'neutral' };

  const steps = [
    { title: `Approve ${symbol}`, detail: 'Allow the pool to use this exact amount', ...approval },
    { title: `Stake ${symbol}`, detail: 'Deposit tokens into the pool', ...stake },
  ];

  return (
    <div className="flex flex-col gap-1">
      <p className="text-muted-foreground text-xs">
        Each step is a separate wallet transaction. Approval is needed only when required.
      </p>
      <ol className="divide-y border-y">
        {steps.map((step, index) => (
          <li key={step.title} className="flex items-center gap-3 py-3">
            <span
              className="bg-selected text-selected-foreground flex size-7 shrink-0 items-center justify-center rounded-md text-xs font-semibold"
              aria-hidden
            >
              {index + 1}
            </span>
            <div className="mr-auto">
              <p className="text-sm font-semibold">{step.title}</p>
              <p className="text-muted-foreground text-xs">{step.detail}</p>
            </div>
            <Badge variant={step.variant}>{step.label}</Badge>
          </li>
        ))}
      </ol>
    </div>
  );
}
