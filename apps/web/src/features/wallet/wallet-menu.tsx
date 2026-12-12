'use client';

import { LogIn } from 'lucide-react';
import Link from 'next/link';
import { DesignIcon } from '@/components/design-icon';
import { NetworkIndicator } from '@/components/layout/network-indicator';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { ConnectWalletDialog } from './connect-wallet-dialog';
import { shortAddress, useWallet } from './use-wallet';
import { useDisconnectWallet } from './use-disconnect-wallet';

const ITEM = 'group h-11 rounded-md border border-transparent font-semibold';

export function WalletMenu({
  variant = 'outline',
  className,
}: {
  variant?: 'default' | 'outline';
  className?: string;
}) {
  const wallet = useWallet();
  const disconnect = useDisconnectWallet();

  // The dialog stays mounted while connecting, so that it can show a failed attempt.
  if (wallet.status !== 'connected') {
    return (
      <ConnectWalletDialog
        variant={variant}
        className={className}
        connecting={wallet.status === 'connecting'}
      />
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className={cn('border-focus h-12 min-[360px]:min-w-44 lg:h-12', className)}
        >
          <DesignIcon name="wallet-check" className="bg-success" />
          <span className="sr-only">Connected wallet</span>
          <span>{shortAddress(wallet.address)}</span>
          <DesignIcon name="wallet-chevron" className="bg-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="bg-card w-100 max-w-[calc(100vw-2rem)] rounded-xl p-0 shadow-[0_12px_24px_#060a1275]"
      >
        <DropdownMenuLabel className="flex flex-col gap-2 p-4 font-normal">
          <span className="flex flex-col gap-1">
            <span className="font-semibold">Connected wallet</span>
            <span className="text-muted-foreground break-all">{wallet.address}</span>
          </span>
          <span className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground text-xs font-medium tracking-wide">
              Current network
            </span>
            <NetworkIndicator />
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="m-0" />
        <div className="p-2">
          <DropdownMenuItem
            asChild
            className={cn(
              ITEM,
              'active:border-focus active:bg-selected active:text-selected-foreground',
            )}
          >
            <Link href="/settings">
              <DesignIcon
                name="settings-gear"
                className="bg-muted-foreground group-active:bg-current"
              />
              Settings
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            className={cn(
              ITEM,
              'data-[variant=destructive]:focus:bg-accent data-[variant=destructive]:focus:text-foreground',
              'active:border-destructive data-[variant=destructive]:active:bg-destructive-surface',
            )}
            onSelect={disconnect}
          >
            <LogIn className="size-5" aria-hidden />
            Disconnect wallet
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
