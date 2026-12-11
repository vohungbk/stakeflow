import { Badge } from '@/components/ui/badge';
import { isBusy, type TransactionKind, type TransactionState } from '@/features/transactions/store';

type Step = { label: string; variant: 'neutral' | 'info' | 'success' };

function running(transaction: TransactionState | undefined, kind: TransactionKind): boolean {
  return transaction?.kind === kind && isBusy(transaction);
}

interface StepText {
  kind: TransactionKind;
  title: string;
  detail: string;
}

/** The two wallet steps of a token deposit: approval first, then the action. */
export function TransactionSteps({
  approveStep,
  actionStep,
  hasAmount,
  approved,
  transaction,
}: {
  approveStep: StepText;
  actionStep: StepText;
  hasAmount: boolean;
  approved: boolean;
  transaction: TransactionState | undefined;
}) {
  const approval: Step = running(transaction, approveStep.kind)
    ? { label: 'In progress', variant: 'info' }
    : approved
      ? { label: 'Approved', variant: 'success' }
      : { label: hasAmount ? 'Required' : 'Not started', variant: 'neutral' };
  const action: Step = running(transaction, actionStep.kind)
    ? { label: 'In progress', variant: 'info' }
    : { label: approved ? 'Ready' : 'Not started', variant: 'neutral' };

  const steps = [
    { ...approveStep, ...approval },
    { ...actionStep, ...action },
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
