'use client';

import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { AssetIcon } from '@/features/portfolio/dashboard/asset-icon';
import { shortAddress } from '@/features/wallet/use-wallet';
import { formatTokenAmount } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Side, SwapForm } from './use-swap-form';

const TRIGGER = 'border-border bg-secondary h-10 gap-1.5 px-2 has-[>svg]:px-2';

/** Desktop opens a dialog. The mobile design has a screen for it, opened by `onOpenScreen`. */
export function TokenSelector({
  side,
  form,
  onOpenScreen,
}: {
  side: Side;
  form: SwapForm;
  onOpenScreen: (side: Side) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = form[side];
  const other = side === 'from' ? form.to : form.from;
  const sideName = side === 'from' ? 'From' : 'To';

  const label = `${sideName} token: ${selected?.symbol ?? 'none selected'}`;
  const content = (
    <>
      <span className="flex items-center gap-2">
        {selected ? <AssetIcon symbol={selected.symbol} className="size-7 lg:size-8" /> : null}
        {selected?.symbol ?? 'Select token'}
      </span>
      <ChevronDown className="text-muted-foreground" aria-hidden />
    </>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        variant="outline"
        className={cn(TRIGGER, 'lg:hidden')}
        aria-label={label}
        onClick={() => onOpenScreen(side)}
      >
        {content}
      </Button>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            TRIGGER,
            'hidden lg:inline-flex lg:h-12 lg:min-w-32 lg:justify-between lg:gap-2 lg:px-2.5 lg:has-[>svg]:px-2.5',
          )}
          aria-label={label}
        >
          {content}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Select the {sideName} token</DialogTitle>
          <DialogDescription>Supported assets on Ethereum Sepolia.</DialogDescription>
        </DialogHeader>
        {form.tokens.length === 0 ? (
          <p className="text-muted-foreground text-sm">No supported assets.</p>
        ) : (
          <ul className="flex max-h-[60dvh] flex-col gap-2 overflow-y-auto">
            {form.tokens.map((token) => {
              const balance = form.balanceOf(token);
              const taken = token.id === other?.id;

              return (
                <li key={token.id}>
                  <Button
                    variant="outline"
                    className="h-auto w-full justify-start gap-3 py-3 lg:h-auto"
                    disabled={taken}
                    aria-pressed={token.id === selected?.id}
                    onClick={() => {
                      form.selectToken(side, token.id);
                      setOpen(false);
                    }}
                  >
                    <AssetIcon symbol={token.symbol} />
                    <span className="flex min-w-0 flex-col items-start">
                      <span>{token.symbol}</span>
                      <span className="text-muted-foreground w-full truncate text-xs font-normal">
                        {token.displayName}
                        {token.contractAddress
                          ? ` · ${shortAddress(token.contractAddress)}`
                          : ' · Native'}
                      </span>
                    </span>
                    <span className="text-muted-foreground ml-auto text-xs font-normal">
                      {taken ? 'Already selected' : null}
                      {!taken && balance.status === 'ready'
                        ? formatTokenAmount(balance.value, token.decimals)
                        : null}
                      {!taken && balance.status === 'loading' ? 'Loading…' : null}
                      {!taken && balance.status === 'error' ? 'Unavailable' : null}
                    </span>
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
