'use client';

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
import type { Slippage } from './slippage-control';
import type { SwapForm } from './use-swap-form';

const BUTTON = 'h-12 w-full lg:h-12';
const NOT_AVAILABLE = 'Not available';

/** The current parameters of the form. There is no quote source, so quoted figures stay missing. */
function ReviewSummary({ form, slippage }: { form: SwapForm; slippage: Slippage }) {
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
  ];
  const quoted = ['Exchange rate', 'Minimum received', 'Price impact', 'Network fee'];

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
          <dd className="text-[2rem] leading-10 font-semibold">
            <span aria-hidden>— </span>
            {form.to?.symbol}
          </dd>
          <dd className="text-warning text-sm">Quote not available yet</dd>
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
        {quoted.map((label) => (
          <div key={label} className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-muted-foreground">{NOT_AVAILABLE}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Execution does not exist yet, so the final action is always disabled. */
function ExecutionUnavailable() {
  return (
    <>
      <Button className={BUTTON} disabled>
        Swap unavailable
      </Button>
      <p className="text-muted-foreground text-xs font-medium">
        This is a review only. Swaps cannot be executed yet. Nothing is signed or sent.
      </p>
    </>
  );
}

/** The desktop review. The button that opens it is part of it, so focus returns there. */
export function ReviewDialog({
  form,
  slippage,
  open,
  onOpenChange,
  triggerClassName,
}: {
  form: SwapForm;
  slippage: Slippage;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  triggerClassName: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className={cn(triggerClassName, 'hidden lg:inline-flex')}>Review swap</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Review swap</DialogTitle>
          <DialogDescription>Check the parameters. There is no live quote.</DialogDescription>
        </DialogHeader>
        <ReviewSummary form={form} slippage={slippage} />
        <ExecutionUnavailable />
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
export function ReviewScreen({
  form,
  slippage,
  onClose,
}: {
  form: SwapForm;
  slippage: Slippage;
  onClose: () => void;
}) {
  return (
    <MobileScreen title="Review swap" description="Check the parameters. There is no live quote.">
      <Card className="p-4">
        <ReviewSummary form={form} slippage={slippage} />
      </Card>
      <ExecutionUnavailable />
      <Button variant="outline" className={BUTTON} onClick={onClose}>
        Edit swap
      </Button>
    </MobileScreen>
  );
}
