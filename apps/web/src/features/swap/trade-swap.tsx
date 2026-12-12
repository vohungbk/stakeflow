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
import { TransactionStates } from './transaction-states';
import { useSwapForm, type Side } from './use-swap-form';

/** `review` is the mobile screen. `review-dialog` is the desktop dialog over the form. */
type Screen = 'form' | `select-${Side}` | 'review' | 'review-dialog';

/**
 * Trade · Swap, user interface only. There is no quote, approval, signature or transaction.
 * Below `lg` the token choice and the swap review are screens of their own, as in the mobile design.
 */
export function TradeSwap() {
  const form = useSwapForm();
  const slippage = useSlippage();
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
        <ReviewScreen form={form} slippage={slippage} onClose={close} />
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
            Swaps not available yet · No live trades
          </p>
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <SwapCard
              form={form}
              onSelectToken={(side) => setScreen(`select-${side}`)}
              action={
                <SwapAction
                  form={form}
                  slippage={slippage}
                  dialogOpen={screen === 'review-dialog'}
                  onDialogOpenChange={(open) => setScreen(open ? 'review-dialog' : 'form')}
                  onOpenScreen={() => setScreen('review')}
                />
              }
              details={
                <div className="lg:hidden">
                  <CompactQuote slippage={slippage} hasAmount={hasAmount} />
                </div>
              }
            />
            <div className="hidden flex-col gap-2 lg:flex">
              <QuoteCard slippage={slippage} hasAmount={hasAmount} />
              <TransactionStates />
            </div>
          </div>
          <div className="hidden lg:block">
            <RecentSwaps />
          </div>
          <p className="text-muted-foreground text-xs font-medium lg:hidden">
            No wallet signature or blockchain action occurs on this page.
          </p>
        </div>
      </div>
    </>
  );
}
