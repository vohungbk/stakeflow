'use client';

import { LogOut, Settings, Wallet } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ConnectWalletDialog } from './connect-wallet-dialog';
import { shortAddress, useWallet } from './use-wallet';
import { useDisconnectWallet } from './use-disconnect-wallet';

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
        <Button variant="outline" className={className}>
          <Wallet aria-hidden />
          <span className="sr-only">Connected wallet</span>
          <span className="font-mono">{shortAddress(wallet.address)}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex flex-col gap-1">
          <span className="text-muted-foreground text-xs font-normal">Connected</span>
          <span className="font-mono">{shortAddress(wallet.address)}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="min-h-11 lg:min-h-9">
          <Link href="/settings">
            <Settings aria-hidden />
            Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem className="min-h-11 lg:min-h-9" onSelect={disconnect}>
          <LogOut aria-hidden />
          Disconnect
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
