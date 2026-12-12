'use client';

import { ArrowUpDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { readiness, useWallet } from '@/features/wallet/use-wallet';
import { formatTokenAmount } from '@/lib/format';
import { outputText, quoteBadge } from './quote-figures';
import { TokenSelector } from './token-selector';
import type { Side, SwapForm } from './use-swap-form';
import type { SwapQuoteState } from './use-swap-quote';

// The field shows focus and errors as one box. The input inside it draws no frame of its own.
const FIELD =
  'bg-background flex h-14 items-center gap-2 rounded-md border px-3 has-[input:focus]:border-focus has-[input:focus]:ring-1 has-[input:focus]:ring-focus has-[input[aria-invalid=true]]:border-destructive! has-[input[aria-invalid=true]]:ring-destructive! lg:h-16 lg:pr-2.5';
// `!` is needed, because the global focus outline is `!important`.
const AMOUNT =
  'h-full min-w-0 flex-1 border-0 bg-transparent px-0 text-[2rem] font-semibold tracking-tight shadow-none focus-visible:ring-0 focus-visible:outline-none! aria-invalid:ring-0 md:text-[2rem] lg:h-full';
const VALUE_NOTE = 'text-muted-foreground text-xs lg:text-sm';

function BalanceText({ form }: { form: SwapForm }) {
  const balance = form.fromBalance;

  if (balance.status === 'loading') return 'Loading balance…';
  if (balance.status === 'error') {
    return (
      <>
        Balance unavailable{' '}
        <button
          type="button"
          className="text-info underline"
          onClick={() => form.refetchBalances()}
        >
          Retry
        </button>
      </>
    );
  }
  if (balance.status === 'ready' && form.from) {
    return (
      <>
        <span className="lg:hidden">Available </span>
        <span className="hidden lg:inline">Available balance </span>
        {formatTokenAmount(balance.value, form.from.decimals)} {form.from.symbol}
      </>
    );
  }
  return 'Available —';
}

/** `details` is the quote block that the mobile design puts inside the card. */
export function SwapCard({
  form,
  quote,
  details,
  action,
  onSelectToken,
}: {
  form: SwapForm;
  quote: SwapQuoteState;
  details: ReactNode;
  action: ReactNode;
  onSelectToken: (side: Side) => void;
}) {
  const wallet = useWallet();
  const network = readiness(wallet);
  let error = form.amountError;
  if (form.insufficient) error = `The amount is more than your ${form.from?.symbol} balance.`;

  return (
    <section aria-labelledby="swap-title">
      <Card className="gap-3 p-4 lg:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 id="swap-title" className="text-lg font-semibold lg:text-2xl">
            Swap tokens
          </h2>
          <span className="text-muted-foreground text-xs font-medium lg:hidden">Sepolia</span>
          <Badge variant="info" className="hidden uppercase lg:inline-flex">
            {quoteBadge(quote)}
          </Badge>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="swap-from" className="font-semibold">
              From
            </Label>
            <div className="flex min-w-0 items-center gap-2 lg:flex-1 lg:justify-between lg:pl-8">
              <p className="text-muted-foreground text-right text-xs lg:text-sm">
                <BalanceText form={form} />
              </p>
              <Button
                variant="outline"
                size="xs"
                className="touch-target"
                disabled={!form.setMax}
                onClick={form.setMax}
              >
                Max
              </Button>
            </div>
          </div>
          <div className={FIELD}>
            <Input
              id="swap-from"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              className={AMOUNT}
              value={form.amount}
              onChange={(event) => form.setAmount(event.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby="swap-from-error"
            />
            <TokenSelector side="from" form={form} onOpenScreen={onSelectToken} />
          </div>
          <p id="swap-from-error" role="status" className="text-warning text-xs empty:hidden">
            {error}
          </p>
          {form.from?.isNative && form.setMax ? (
            <p className="text-muted-foreground text-xs">
              Keep some {form.from.symbol} for the network fee.
            </p>
          ) : null}
          <p className={`${VALUE_NOTE} hidden lg:block`}>Approx. value —</p>
        </div>

        <div className="flex lg:justify-center">
          <Button
            variant="outline"
            className="bg-selected size-9 rounded-full p-0 lg:size-9"
            aria-label="Switch the From and To tokens"
            onClick={form.switchDirection}
          >
            <ArrowUpDown aria-hidden />
          </Button>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="swap-to" className="font-semibold">
              To
            </Label>
            <span className="text-muted-foreground text-xs lg:text-sm">Estimated output</span>
          </div>
          <div className={FIELD}>
            <Input
              id="swap-to"
              readOnly
              value={outputText(quote, form.to)}
              placeholder={quote.status === 'loading' ? 'Loading…' : '—'}
              className={AMOUNT}
              aria-describedby="swap-to-value"
            />
            <TokenSelector side="to" form={form} onOpenScreen={onSelectToken} />
          </div>
          <p id="swap-to-value" className={VALUE_NOTE}>
            USD equivalent —
          </p>
        </div>

        {details}
        {action}

        <p className="text-muted-foreground hidden text-sm lg:block">
          {network === 'disconnected' ? 'Connect a wallet to check your balances. ' : null}
          {network === 'wrong-network' ? 'Switch to Sepolia to check your balances. ' : null}
          Swaps use Uniswap on Sepolia, with test tokens only.
        </p>
        <p className="text-info hidden text-xs font-medium lg:block">
          Next: Select Token · Approve Token · Swap
        </p>
      </Card>
    </section>
  );
}
