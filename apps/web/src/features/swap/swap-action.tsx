'use client';

import { Button } from '@/components/ui/button';
import { SwitchNetworkButton } from '@/features/wallet/switch-network-button';
import { readiness, useWallet } from '@/features/wallet/use-wallet';
import { WalletMenu } from '@/features/wallet/wallet-menu';
import type { Slippage } from './slippage-control';
import { ReviewDialog } from './swap-review';
import type { SwapForm } from './use-swap-form';
import type { SwapExecution } from './use-swap-execution';
import type { SwapQuoteState } from './use-swap-quote';

const FULL = 'h-12 w-full lg:h-12';

/**
 * Why the swap cannot be reviewed, as the button label. Undefined when the form is complete. The
 * wallet and its network are checked separately. The same token cannot be on both sides.
 */
export function reviewBlocker(form: SwapForm, slippage: Slippage): string | undefined {
  if (!form.from || !form.to) return 'Select token';
  if (form.amountError) return 'Enter a valid amount';
  if (form.value === undefined) return 'Enter amount';
  if (form.fromBalance.status === 'loading') return 'Loading balance…';
  if (form.fromBalance.status !== 'ready') return 'Balance unavailable';
  if (form.insufficient) return `Insufficient ${form.from.symbol} balance`;
  if (!slippage.percent) return 'Set slippage tolerance';
  return undefined;
}

/** Below `lg` the review is a screen, opened by `onOpenScreen`. Above it, it is a dialog. */
export function SwapAction({
  form,
  slippage,
  quote,
  execution,
  dialogOpen,
  onDialogOpenChange,
  onOpenScreen,
}: {
  form: SwapForm;
  slippage: Slippage;
  quote: SwapQuoteState;
  execution: SwapExecution;
  dialogOpen: boolean;
  onDialogOpenChange: (open: boolean) => void;
  onOpenScreen: () => void;
}) {
  const wallet = useWallet();

  // While it is not connected, the wallet menu is the connect button and its dialog.
  if (wallet.status !== 'connected') return <WalletMenu variant="default" className={FULL} />;
  if (readiness(wallet) === 'wrong-network') return <SwitchNetworkButton className={FULL} />;

  const blocker = reviewBlocker(form, slippage);
  if (blocker) {
    return (
      <Button className={FULL} disabled>
        {blocker}
      </Button>
    );
  }

  // An expired quote can be reviewed, and is refreshed there.
  const ready = quote.status === 'ready';
  let label = 'Review swap';
  if (quote.status === 'loading') label = 'Getting quote…';
  else if (!ready) label = 'No quote available';

  return (
    <>
      <div className="flex flex-col gap-2 lg:hidden">
        <Button className={FULL} disabled={!ready} onClick={onOpenScreen}>
          {label}
        </Button>
        <p className="text-muted-foreground text-center text-xs">
          Nothing is sent until you confirm in your wallet.
        </p>
      </div>
      <ReviewDialog
        form={form}
        slippage={slippage}
        quote={quote}
        execution={execution}
        open={dialogOpen}
        onOpenChange={onDialogOpenChange}
        triggerClassName={FULL}
        triggerLabel={label}
        triggerDisabled={!ready}
      />
    </>
  );
}
