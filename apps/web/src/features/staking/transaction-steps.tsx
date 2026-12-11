'use client';

import { SectionCard } from '@/components/section-card';
import { Badge } from '@/components/ui/badge';
import { symbolOr } from '@/features/contracts/format-read';
import { usePool } from '@/features/contracts/use-pool';

export function TransactionSteps() {
  const symbol = symbolOr(usePool().stakingToken, 'tokens');
  const steps = [
    { title: `Approve ${symbol}`, detail: 'Allow the pool to use your tokens' },
    { title: `Stake ${symbol}`, detail: 'Deposit tokens into the pool' },
  ];

  return (
    <SectionCard
      id="steps-heading"
      title="Transaction steps"
      description="Each step is a separate on-chain transaction. Approval is needed only when required."
    >
      <ol className="divide-y border-t">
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
            <Badge variant="neutral">Not started</Badge>
          </li>
        ))}
      </ol>
    </SectionCard>
  );
}
