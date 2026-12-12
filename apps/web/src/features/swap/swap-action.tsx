'use client';

import { Button } from '@/components/ui/button';
import { SwitchNetworkButton } from '@/features/wallet/switch-network-button';
import { readiness, useWallet } from '@/features/wallet/use-wallet';
import { WalletMenu } from '@/features/wallet/wallet-menu';
import type { Slippage } from './slippage-control';
import { ReviewDialog } from './swap-review';
import type { SwapForm } from './use-swap-form';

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
  dialogOpen,
  onDialogOpenChange,
  onOpenScreen,
}: {
  form: SwapForm;
  slippage: Slippage;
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

  return (
    <>
      <div className="flex flex-col gap-2 lg:hidden">
        <Button className={FULL} onClick={onOpenScreen}>
          Review swap
        </Button>
        <p className="text-muted-foreground text-center text-xs">Review only. Nothing is sent.</p>
      </div>
      <ReviewDialog
        form={form}
        slippage={slippage}
        open={dialogOpen}
        onOpenChange={onDialogOpenChange}
        triggerClassName={FULL}
      />
    </>
  );
}
