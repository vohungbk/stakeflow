'use client';

import { SWAP_PROXY_ADDRESS } from '@stakeflow/shared';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { shortAddress, useWallet } from '@/features/wallet/use-wallet';
import { NETWORK_NAME } from '@/lib/constants';
import { formatTokenAmount } from '@/lib/format';
import { cn } from '@/lib/utils';
import { MobileScreen } from './mobile-screen';
import { FIGURES, outputText, quoteFigures, quoteStateText } from './quote-figures';
import type { Slippage } from './slippage-control';
import { SwapTransactionStatus } from './swap-transaction-status';
import type { SwapForm } from './use-swap-form';
import type { SwapExecution, SwapStep } from './use-swap-execution';
import type { SwapQuoteState } from './use-swap-quote';

const BUTTON = 'h-12 w-full lg:h-12';
const NOT_AVAILABLE = 'Not available';

interface ReviewProps {
  form: SwapForm;
  slippage: Slippage;
  quote: SwapQuoteState;
  execution: SwapExecution;
}

const APPROVAL_TEXT: Record<SwapStep['status'], string> = {
  unavailable: NOT_AVAILABLE,
  checking: 'Checking…',
  'allowance-error': NOT_AVAILABLE,
  approve: 'Required',
  swap: 'Approved',
};

/** The parameters of the form with the figures of the current quote. */
function ReviewSummary({ form, slippage, quote, execution }: ReviewProps) {
  const wallet = useWallet();
  const balance = form.fromBalance;

  const rows = [
    {
      label: 'Available balance',
      value:
        balance.status === 'ready' && form.from
          ? `${formatTokenAmount(balance.value, form.from.decimals)} ${form.from.symbol}`
          : NOT_AVAILABLE,
    },
    { label: 'Slippage tolerance', value: slippage.percent ? `${slippage.percent}%` : 'Not set' },
    { label: 'Network', value: NETWORK_NAME },
    {
      label: 'Wallet',
      value: wallet.status === 'connected' ? shortAddress(wallet.address) : NOT_AVAILABLE,
    },
    {
      label: 'Token approval',
      value: form.from?.isNative ? 'Not needed' : APPROVAL_TEXT[execution.step.status],
    },
  ];
  const figures = quoteFigures(quote, form.from, form.to);
  const output = outputText(quote, form.to);

  return (
    <div className="flex flex-col gap-3">
      <dl className="flex flex-col gap-2">
        <div>
          <dt className="text-muted-foreground text-xs">From</dt>
          <dd className="text-[2rem] leading-10 font-semibold break-all">
            {form.amount.trim()} {form.from?.symbol}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-xs">To (estimated)</dt>
          <dd className="text-[2rem] leading-10 font-semibold break-all">
            {output || <span aria-hidden>—</span>} {form.to?.symbol}
          </dd>
          <dd
            className={cn(
              'text-sm',
              quote.status === 'ready' && !quote.expired ? 'text-muted-foreground' : 'text-warning',
            )}
          >
            {quoteStateText(quote, true)}
          </dd>
        </div>
      </dl>
      <dl className="flex flex-col gap-3 border-t pt-3 text-sm">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className="font-medium">{row.value}</dd>
          </div>
        ))}
      </dl>
      <dl className="flex flex-col gap-3 border-t pt-3 text-sm">
        {FIGURES.map((label) => (
          <div key={label} className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className={figures[label] ? 'text-right font-medium' : 'text-muted-foreground'}>
              {figures[label] ?? NOT_AVAILABLE}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** The next action of the swap: a new quote, an approval or the swap itself. */
function ExecutionActions({ form, quote, execution }: Omit<ReviewProps, 'slippage'>) {
  const { step } = execution;
  const symbol = form.from?.symbol;
  const stale = quote.status === 'error' || (quote.status === 'ready' && quote.expired);

  let button = (
    <Button className={BUTTON} disabled>
      {step.status === 'unavailable' ? step.reason : 'Checking allowance…'}
    </Button>
  );
  if (stale) {
    button = (
      <Button className={BUTTON} onClick={quote.refresh}>
        Refresh quote
      </Button>
    );
  } else if (step.status === 'allowance-error') {
    button = (
      <Button className={BUTTON} onClick={step.retry}>
        Retry allowance check
      </Button>
    );
  } else if (step.status === 'approve') {
    button = (
      <Button className={BUTTON} onClick={step.run}>
        Approve {symbol}
      </Button>
    );
  } else if (step.status === 'swap') {
    button = (
      <Button className={BUTTON} onClick={step.run}>
        Swap
      </Button>
    );
  }

  return (
    <>
      {step.status === 'approve' ? (
        <p className="text-muted-foreground text-sm">
          Uniswap needs your approval before it can move your {symbol}. You approve exactly{' '}
          {form.amount.trim()} {symbol} for the contract {shortAddress(SWAP_PROXY_ADDRESS)}. This is
          a separate transaction, and the swap follows after it is confirmed.
        </p>
      ) : null}
      {button}
      <SwapTransactionStatus execution={execution} />
      <p className="text-muted-foreground text-xs font-medium">
        Sepolia test tokens only. Nothing is sent until you confirm in your wallet.
      </p>
    </>
  );
}

/** The desktop review. The button that opens it is part of it, so focus returns there. */
export function ReviewDialog({
  open,
  onOpenChange,
  triggerClassName,
  triggerLabel,
  triggerDisabled,
  ...review
}: ReviewProps & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  triggerClassName: string;
  triggerLabel: string;
  triggerDisabled: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button
          className={cn(triggerClassName, 'hidden lg:inline-flex')}
          disabled={triggerDisabled}
        >
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Review swap</DialogTitle>
          <DialogDescription>Check the parameters before you confirm.</DialogDescription>
        </DialogHeader>
        <ReviewSummary {...review} />
        <ExecutionActions {...review} />
        <DialogClose asChild>
          <Button variant="outline" className={BUTTON}>
            Edit swap
          </Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}

/** The mobile design has a screen for the review. */
export function ReviewScreen({ onClose, ...review }: ReviewProps & { onClose: () => void }) {
  return (
    <MobileScreen title="Review swap" description="Check the parameters before you confirm.">
      <Card className="p-4">
        <ReviewSummary {...review} />
      </Card>
      <ExecutionActions {...review} />
      <Button variant="outline" className={BUTTON} onClick={onClose}>
        Edit swap
      </Button>
    </MobileScreen>
  );
}
