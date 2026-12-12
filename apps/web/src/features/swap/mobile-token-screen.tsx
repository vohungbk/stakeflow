'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AssetIcon } from '@/features/portfolio/dashboard/asset-icon';
import { formatTokenAmount } from '@/lib/format';
import { MobileScreen } from './mobile-screen';
import type { Side, SwapBalance, SwapForm } from './use-swap-form';

function balanceText(balance: SwapBalance, decimals: number): string {
  if (balance.status === 'ready')
    return `Available · ${formatTokenAmount(balance.value, decimals)}`;
  if (balance.status === 'loading') return 'Loading balance…';
  return 'Available · —';
}

export function MobileTokenScreen({
  side,
  form,
  onClose,
}: {
  side: Side;
  form: SwapForm;
  onClose: () => void;
}) {
  const sideName = side === 'from' ? 'From' : 'To';
  const other = side === 'from' ? form.to : form.from;

  return (
    <MobileScreen title={`Select ${sideName} token`} description="Choose an asset for this swap.">
      <Card className="gap-0 p-3">
        <ul className="flex flex-col gap-2">
          {form.tokens.map((token) => {
            const taken = token.id === other?.id;

            return (
              <li key={token.id}>
                <button
                  type="button"
                  className="flex min-h-11 w-full items-center gap-2.5 rounded-md text-left disabled:opacity-60"
                  disabled={taken}
                  aria-pressed={token.id === form[side]?.id}
                  onClick={() => {
                    form.selectToken(side, token.id);
                    onClose();
                  }}
                >
                  <AssetIcon symbol={token.symbol} />
                  <span className="w-12 shrink-0 text-sm font-semibold">{token.symbol}</span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-semibold">{token.displayName}</span>
                    <span className="text-muted-foreground text-xs font-medium">
                      {balanceText(form.balanceOf(token), token.decimals)}
                    </span>
                  </span>
                  <span className="text-info ml-auto text-sm font-semibold">
                    {taken ? 'In use' : 'Select'}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Card>
      <p className="text-muted-foreground text-xs font-medium">
        Supported assets on Ethereum Sepolia.
      </p>
      <Button variant="outline" className="h-12 w-full" onClick={onClose}>
        Cancel
      </Button>
    </MobileScreen>
  );
}
