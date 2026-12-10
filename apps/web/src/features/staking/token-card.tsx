import { Layers } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { CHAIN_ID, NETWORK_NAME, TOKEN_NAME, TOKEN_SYMBOL } from '@/lib/constants';

export function TokenCard() {
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="bg-selected text-selected-foreground flex size-14 items-center justify-center rounded-md">
            <Layers className="size-6" aria-hidden />
          </span>
          <div>
            <p className="text-selected-foreground text-xs font-medium tracking-wide uppercase">
              Staking token
            </p>
            <p className="text-2xl font-semibold">{TOKEN_NAME}</p>
          </div>
        </div>
        <div className="text-sm sm:text-right">
          <p className="font-semibold">{TOKEN_SYMBOL} / ERC-20</p>
          <p className="text-muted-foreground">
            {NETWORK_NAME} · Chain ID {CHAIN_ID}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
