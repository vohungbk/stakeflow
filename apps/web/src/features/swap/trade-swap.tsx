'use client';

import { useCallback, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { readiness, useWallet } from '@/features/wallet/use-wallet';
import { cn } from '@/lib/utils';
import { MobileTokenScreen } from './mobile-token-screen';
import { CompactQuote, QuoteCard } from './quote-details';
import { RecentSwaps } from './recent-swaps';
import { useSlippage } from './slippage-control';
import { reviewBlocker, SwapAction } from './swap-action';
import { SwapCard } from './swap-card';
import { ReviewScreen } from './swap-review';
import { SwapTransactionStatus } from './swap-transaction-status';
import { TransactionStates } from './transaction-states';
import { useSwapExecution } from './use-swap-execution';
import { useSwapForm, type Side } from './use-swap-form';
import { useSwapQuote } from './use-swap-quote';

/** `review` is the mobile screen. `review-dialog` is the desktop dialog over the form. */
type Screen = 'form' | `select-${Side}` | 'review' | 'review-dialog';

/**
 * Trade · Swap on Sepolia: a live quote, an exact approval and a swap sent by the wallet.
 * Below `lg` the token choice and the swap review are screens of their own, as in the mobile design.
 */
export function TradeSwap() {
  const form = useSwapForm();
  const slippage = useSlippage();
  const quote = useSwapQuote(form, slippage);
  const execution = useSwapExecution(form, quote);
  const [screen, setScreen] = useState<Screen>('form');
  const hasAmount = form.value !== undefined;
  const close = useCallback(() => setScreen('form'), []);

  const wallet = useWallet();
  const reviewing = screen === 'review' || screen === 'review-dialog';
  // A review belongs to a valid form. A disconnect, another account or network, or a balance that
  // no longer covers the amount ends it.
  if (reviewing && (readiness(wallet) !== 'ready' || reviewBlocker(form, slippage))) {
    setScreen('form');
  }

  return (
    <>
      {screen === 'review' ? (
        <ReviewScreen
          form={form}
          slippage={slippage}
          quote={quote}
          execution={execution}
          onClose={close}
        />
      ) : null}
      {screen === 'select-from' || screen === 'select-to' ? (
        <MobileTokenScreen
          side={screen === 'select-from' ? 'from' : 'to'}
          form={form}
          onClose={close}
        />
      ) : null}

      <div className={cn(screen !== 'form' && screen !== 'review-dialog' && 'hidden lg:block')}>
        <div className="max-lg:[&_h1+p]:text-sm">
          <PageHeader
            title="Trade"
            description="Swap tokens securely through decentralized liquidity providers."
          />
        </div>
        <div className="flex flex-col gap-4">
          <p className="bg-info-surface text-info rounded-md px-2.5 py-2 text-xs font-medium uppercase lg:hidden">
            Sepolia testnet · Test tokens only
          </p>
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <SwapCard
              form={form}
              quote={quote}
              onSelectToken={(side) => setScreen(`select-${side}`)}
              action={
                <SwapAction
                  form={form}
                  slippage={slippage}
                  quote={quote}
                  execution={execution}
                  dialogOpen={screen === 'review-dialog'}
                  onDialogOpenChange={(open) => setScreen(open ? 'review-dialog' : 'form')}
                  onOpenScreen={() => setScreen('review')}
                />
              }
              details={
                <div className="lg:hidden">
                  <CompactQuote
                    quote={quote}
                    slippage={slippage}
                    hasAmount={hasAmount}
                    from={form.from}
                    to={form.to}
                  />
                </div>
              }
            />
            <div className="hidden flex-col gap-2 lg:flex">
              <SwapTransactionStatus execution={execution} />
              <QuoteCard
                quote={quote}
                slippage={slippage}
                hasAmount={hasAmount}
                from={form.from}
                to={form.to}
              />
              <TransactionStates />
            </div>
          </div>
          <div className="hidden lg:block">
            <RecentSwaps />
          </div>
          <div className="lg:hidden">
            <SwapTransactionStatus execution={execution} />
          </div>
        </div>
      </div>
    </>
  );
}
