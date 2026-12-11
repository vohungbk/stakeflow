'use client';

import { Settings, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useConnect, useConnectors } from 'wagmi';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { connectErrorMessage } from './errors';

/** The generic `injected()` connector. Every other connector was announced through EIP-6963. */
const GENERIC_ID = 'injected';

function WalletOptions({ onConnected }: { onConnected: () => void }) {
  const connectors = useConnectors();
  const { mutate, isPending, error } = useConnect();

  const announced = connectors.filter((connector) => connector.id !== GENERIC_ID);
  // Older wallets only set `window.ethereum`. This renders after a click, so `window` exists.
  const hasLegacyProvider = 'ethereum' in window && Boolean(window.ethereum);
  const options = announced.length > 0 ? announced : hasLegacyProvider ? connectors : [];

  if (options.length === 0) {
    return (
      <div
        role="status"
        className="flex flex-col gap-1 rounded-md border border-dashed p-4 text-sm"
      >
        <p className="font-semibold">No wallet found</p>
        <p className="text-muted-foreground">
          Install or enable a browser wallet extension, then reload this page. On a phone, open this
          page in your wallet app&apos;s browser.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {options.map((connector) => (
        <Button
          key={connector.uid}
          variant="outline"
          className="h-12 justify-start lg:h-12"
          disabled={isPending}
          onClick={() => mutate({ connector }, { onSuccess: onConnected })}
        >
          <Wallet aria-hidden />
          {connector.id === GENERIC_ID ? 'Browser wallet' : connector.name}
        </Button>
      ))}
      <p role="status" className="text-muted-foreground text-sm">
        {isPending ? 'Connecting… Confirm the request in your wallet.' : null}
        {error ? connectErrorMessage(error) : null}
      </p>
    </div>
  );
}

export function ConnectWalletDialog({
  variant,
  className,
  connecting,
}: {
  variant: 'default' | 'outline';
  className?: string;
  connecting: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={variant} className={className}>
          <Wallet aria-hidden />
          {connecting ? 'Connecting…' : 'Connect wallet'}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Connect wallet</DialogTitle>
          <DialogDescription>Choose a wallet installed in this browser.</DialogDescription>
        </DialogHeader>
        <WalletOptions onConnected={() => setOpen(false)} />
        {/* The sidebar has no Settings link, so the wallet entry point keeps one. */}
        <Button variant="ghost" className="justify-start" asChild>
          <Link href="/settings" onClick={() => setOpen(false)}>
            <Settings aria-hidden />
            Settings
          </Link>
        </Button>
      </DialogContent>
    </Dialog>
  );
}
