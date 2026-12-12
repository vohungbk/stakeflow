'use client';

import { useCallback, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { cn } from '@/lib/utils';
import { MobileSwapFlow, type FlowStep } from './mobile-swap-flow';
import { MobileTokenScreen } from './mobile-token-screen';
import { CompactQuote, QuoteCard } from './quote-details';
import { RecentSwaps } from './recent-swaps';
import { useSlippage } from './slippage-control';
import { SwapCard } from './swap-card';
import { TransactionStates } from './transaction-states';
import { useSwapForm, type Side } from './use-swap-form';

type Screen = 'form' | `select-${Side}` | FlowStep;

/**
 * Trade · Swap, user interface only. There is no quote, approval, signature or transaction.
 * Below `lg` the token choice and the swap preview are screens of their own, as in the mobile design.
 */
export function TradeSwap() {
  const form = useSwapForm();
  const slippage = useSlippage();
  const [screen, setScreen] = useState<Screen>('form');
  const hasAmount = form.value !== undefined;
  const close = useCallback(() => setScreen('form'), []);

  const step =
    screen === 'approval' || screen === 'review' || screen === 'pending' || screen === 'success'
      ? screen
      : undefined;
  // A preview belongs to a valid form. Another account or network ends it.
  if (step && !form.ready) setScreen('form');

  return (
    <>
      {step ? (
        <MobileSwapFlow
          step={step}
          form={form}
          slippage={slippage.percent}
          onStep={setScreen}
          onCancel={close}
          onDone={() => {
            form.setAmount('');
            close();
          }}
        />
      ) : null}
      {screen === 'select-from' || screen === 'select-to' ? (
        <MobileTokenScreen
          side={screen === 'select-from' ? 'from' : 'to'}
          form={form}
          onClose={close}
        />
      ) : null}

      <div className={cn(screen !== 'form' && 'hidden lg:block')}>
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
              // A native asset has no allowance, so it has no approval screen.
              onPreview={() => setScreen(form.from?.isNative ? 'review' : 'approval')}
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
