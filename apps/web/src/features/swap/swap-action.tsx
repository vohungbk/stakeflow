'use client';

import { Button } from '@/components/ui/button';
import { SwitchNetworkButton } from '@/features/wallet/switch-network-button';
import { readiness, useWallet } from '@/features/wallet/use-wallet';
import { WalletMenu } from '@/features/wallet/wallet-menu';
import type { SwapForm } from './use-swap-form';
import { cn } from '@/lib/utils';

const FULL = 'h-12 w-full lg:h-12';

/** The label says what is missing. Nothing here signs or sends a transaction. */
function blockedLabel(form: SwapForm): string {
  if (!form.from || !form.to) return 'Select token';
  if (form.amountError) return 'Enter a valid amount';
  if (form.value === undefined) return 'Enter amount';
  if (form.fromBalance.status === 'loading') return 'Loading balance…';
  if (form.fromBalance.status !== 'ready') return 'Balance unavailable';
  if (form.insufficient) return `Insufficient ${form.from.symbol} balance`;
  return 'Swap unavailable';
}

export function SwapAction({ form, onPreview }: { form: SwapForm; onPreview: () => void }) {
  const wallet = useWallet();

  // While it is not connected, the wallet menu is the connect button and its dialog.
  if (wallet.status !== 'connected') return <WalletMenu variant="default" className={FULL} />;
  if (readiness(wallet) === 'wrong-network') return <SwitchNetworkButton className={FULL} />;

  // The mobile design has the swap screens, so there a complete form opens their preview.
  if (form.ready && form.from) {
    return (
      <>
        <div className="flex flex-col gap-2 lg:hidden">
          <Button className={FULL} onClick={onPreview}>
            {form.from.isNative ? 'Review swap' : `Approve ${form.from.symbol}`}
          </Button>
          <p className="text-muted-foreground text-center text-xs">
            Preview only. Nothing is sent.
          </p>
        </div>
        <Button className={cn(FULL, 'hidden lg:inline-flex')} disabled>
          Swap unavailable
        </Button>
      </>
    );
  }

  return (
    <Button className={FULL} disabled>
      {blockedLabel(form)}
    </Button>
  );
}
