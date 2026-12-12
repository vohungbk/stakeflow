'use client';

import { SwitchNetworkButton } from '@/features/wallet/switch-network-button';
import { useWallet, type Wallet } from '@/features/wallet/use-wallet';
import { NETWORK_NAME } from '@/lib/constants';
import { cn } from '@/lib/utils';

type Indicator = { label: string; dot: string; box?: string };

function indicator(wallet: Wallet): Indicator {
  // Without a connection this only names the supported network.
  if (wallet.status !== 'connected') return { label: NETWORK_NAME, dot: 'bg-muted-foreground' };
  if (wallet.network === 'sepolia') return { label: NETWORK_NAME, dot: 'bg-success' };
  const mismatch = { dot: 'bg-warning', box: 'border-warning text-warning' };
  if (wallet.network === 'unsupported') return { label: 'Wrong network', ...mismatch };
  return { label: 'Network unknown', ...mismatch };
}

export function NetworkIndicator() {
  const { label, dot, box }: Indicator = indicator(useWallet());

  return (
    <span
      className={cn(
        'bg-background inline-flex h-9 items-center gap-2 rounded-md border px-4 text-sm font-semibold whitespace-nowrap',
        box,
      )}
    >
      <span className={cn('size-2 rounded-full', dot)} aria-hidden />
      {label}
    </span>
  );
}

/** The indicator with a switch action while the wallet is not on Sepolia. */
export function NetworkStatus() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <NetworkIndicator />
      <SwitchNetworkButton />
    </div>
  );
}
