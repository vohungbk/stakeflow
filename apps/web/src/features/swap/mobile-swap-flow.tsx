'use client';

import { Check, Clock } from 'lucide-react';
import Link from 'next/link';
import { useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MobileScreen } from './mobile-screen';
import type { SwapForm } from './use-swap-form';

export type FlowStep = 'approval' | 'review' | 'pending' | 'success';

/** How long the pending screen stays before the success screen. It is only a visual state. */
const PENDING_MS = 2500;
const BUTTON = 'h-12 w-full';
const NOTE = 'text-muted-foreground text-xs font-medium';

const pendingBadge = (
  <Badge variant="info">
    <Clock aria-hidden />
    Pending
  </Badge>
);

/**
 * The swap screens of the mobile design, as a preview. No wallet request, signature or transaction
 * happens. Without a quote source, every quoted figure and the transaction hash stay empty.
 */
export function MobileSwapFlow({
  step,
  form,
  slippage,
  onStep,
  onCancel,
  onDone,
}: {
  step: FlowStep;
  form: SwapForm;
  slippage: string | undefined;
  onStep: (step: FlowStep) => void;
  onCancel: () => void;
  onDone: () => void;
}) {
  useEffect(() => {
    if (step !== 'pending') return;
    const timer = setTimeout(() => onStep('success'), PENDING_MS);
    return () => clearTimeout(timer);
  }, [step, onStep]);

  const sell = `${form.amount.trim()} ${form.from?.symbol}`;
  const buy = form.to?.symbol;

  if (step === 'approval') {
    return (
      <MobileScreen title="Approval pending" description="Preview only · no wallet approval.">
        <Card className="gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-lg font-semibold">Approve {form.from?.symbol}</p>
            {pendingBadge}
          </div>
          <p className="text-muted-foreground text-sm">Sample state of a wallet approval.</p>
        </Card>
        <p className="font-medium">Token allowance · {sell}</p>
        <Button className={BUTTON} onClick={() => onStep('review')}>
          Continue to review
        </Button>
        <p className={NOTE}>No wallet or blockchain request is sent.</p>
      </MobileScreen>
    );
  }

  if (step === 'review') {
    const rows = [
      { label: 'Minimum received', value: '—' },
      { label: 'Price impact', value: '—' },
      { label: 'Network fee', value: '—' },
      { label: 'Slippage', value: slippage ? `${slippage}%` : '—' },
    ];

    return (
      <MobileScreen title="Review swap" description="Preview only · there is no live quote.">
        <Card className="gap-3 p-4">
          <div className="flex flex-col gap-2 text-[2rem] leading-10 font-semibold break-all">
            <p>{sell}</p>
            <p>≈ — {buy}</p>
          </div>
          <p className="text-muted-foreground text-sm">≈ $ —</p>
          <dl className="flex flex-col gap-3 text-sm">
            {rows.map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Button className={BUTTON} onClick={() => onStep('pending')}>
          Confirm swap
        </Button>
        <Button variant="outline" className={BUTTON} onClick={onCancel}>
          Cancel
        </Button>
        <p className={NOTE}>Preview only · no trade will be submitted.</p>
      </MobileScreen>
    );
  }

  if (step === 'pending') {
    return (
      <MobileScreen title="Transaction pending" description="Preview of the network confirmation.">
        <Card className="items-start gap-3 p-4">
          {pendingBadge}
          <p className="text-lg font-semibold break-all">
            {sell} → — {buy}
          </p>
          <p className="text-muted-foreground text-sm">Transaction hash —</p>
        </Card>
        <p className={NOTE}>This is a timed visual state; no transaction is sent.</p>
      </MobileScreen>
    );
  }

  return (
    <MobileScreen title="Swap complete" description="Preview only · nothing was swapped.">
      <Card className="items-start gap-3 p-4">
        <Badge variant="success">
          <Check aria-hidden />
          Success
        </Badge>
        <p className="text-[2rem] leading-10 font-semibold">— {buy}</p>
        <p className="text-muted-foreground text-sm">≈ $ — received</p>
        <p className="text-info text-xs font-medium">Transaction hash —</p>
      </Card>
      <p className={NOTE}>Sample screen only · not on-chain.</p>
      <Button variant="outline" className={BUTTON} onClick={onDone}>
        Back to Trade
      </Button>
      <Button className={BUTTON} asChild>
        <Link href="/transactions">View history</Link>
      </Button>
    </MobileScreen>
  );
}
